use chrono::Utc;
use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppError;
use crate::models::document::{ConfidentialityLevel, DocumentStatus};
use crate::repositories::document_repo;
use crate::repositories::loan_repo::{LoanRepository, LoanWithRelations};
use crate::schemas::loan::{
    CancelLoanRequest, CreateLoanRequest, ReturnLoanRequest,
};

pub struct LoanService;

impl LoanService {
    pub async fn create(
        db: &PgPool,
        admin_id: Uuid,
        req: CreateLoanRequest,
    ) -> Result<LoanWithRelations, AppError> {
        // 1. Documento existe y no está soft-deleted
        let doc = document_repo::find_by_id(db, req.document_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("DOCUMENT_NOT_FOUND", "Documento no encontrado")
            })?;

        if doc.deleted_at.is_some() {
            return Err(AppError::not_found(
                "DOCUMENT_NOT_FOUND",
                "Documento no encontrado",
            ));
        }

        // 2. Estado incompatible
        let incompatible_status = match doc.status {
            DocumentStatus::Missing => Some("missing"),
            DocumentStatus::Retired => Some("retired"),
            DocumentStatus::PendingArchive | DocumentStatus::Archived => None,
        };
        if let Some(status_str) = incompatible_status {
            return Err(AppError::unprocessable(
                "DOC_MISSING_OR_RETIRED",
                format!("No se puede prestar un documento en estado '{status_str}'"),
            ));
        }

        // 3. no_exit requiere autorización (trim para no aceptar "   ")
        let auth_note = req
            .authorization_note
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_owned);

        if matches!(doc.confidentiality, ConfidentialityLevel::NoExit) && auth_note.is_none() {
            return Err(AppError::unprocessable(
                "NO_EXIT_REQUIRES_AUTH",
                "El documento es no_exit: se requiere authorization_note",
            ));
        }

        // 4. Préstamo activo previo — el índice único parcial lo respalda,
        //    pero chequeamos antes para devolver LOAN_ALREADY_ACTIVE en vez de 23505.
        if LoanRepository::find_active_by_document(db, req.document_id)
            .await?
            .is_some()
        {
            return Err(AppError::conflict(
                "LOAN_ALREADY_ACTIVE",
                "El documento ya tiene un préstamo activo",
            ));
        }

        // 5. due_at > now() — el CHECK lo cubre; fallamos temprano para 422 limpio.
        if req.due_at <= Utc::now() {
            return Err(AppError::unprocessable(
                "DUE_AT_IN_PAST",
                "due_at debe ser futuro",
            ));
        }

        // 6. Insert (el trigger sigue siendo red de seguridad)
        let loan = LoanRepository::create(
            db,
            req.document_id,
            req.borrower_person_id,
            req.due_at,
            auth_note,
            req.notes,
            admin_id,
        )
        .await?;

        Ok(loan)
    }

    pub async fn return_loan(
        db: &PgPool,
        loan_id: Uuid,
        req: ReturnLoanRequest,
    ) -> Result<LoanWithRelations, AppError> {
        let existing = LoanRepository::find_by_id(db, loan_id)
            .await?
            .ok_or_else(|| AppError::not_found("LOAN_NOT_FOUND", "Préstamo no encontrado"))?;

        if !matches!(existing.status, crate::models::loan::LoanStatus::Active) {
            return Err(AppError::conflict(
                "LOAN_NOT_ACTIVE",
                "El préstamo ya no está activo",
            ));
        }

        LoanRepository::return_loan(db, loan_id, req.notes)
            .await?
            .ok_or_else(|| {
                AppError::conflict(
                    "LOAN_NOT_ACTIVE",
                    "El préstamo cambió de estado durante la operación",
                )
            })
    }

    pub async fn cancel(
        db: &PgPool,
        loan_id: Uuid,
        req: CancelLoanRequest,
    ) -> Result<LoanWithRelations, AppError> {
        let reason = req.reason.trim();
        if reason.is_empty() {
            return Err(AppError::unprocessable(
                "CANCEL_REASON_REQUIRED",
                "reason no puede estar vacío",
            ));
        }

        let existing = LoanRepository::find_by_id(db, loan_id)
            .await?
            .ok_or_else(|| AppError::not_found("LOAN_NOT_FOUND", "Préstamo no encontrado"))?;

        if !matches!(existing.status, crate::models::loan::LoanStatus::Active) {
            return Err(AppError::conflict(
                "LOAN_NOT_ACTIVE",
                "El préstamo ya no está activo",
            ));
        }

        LoanRepository::cancel_loan(db, loan_id, reason.to_owned())
            .await?
            .ok_or_else(|| {
                AppError::conflict(
                    "LOAN_NOT_ACTIVE",
                    "El préstamo cambió de estado durante la operación",
                )
            })
    }
}