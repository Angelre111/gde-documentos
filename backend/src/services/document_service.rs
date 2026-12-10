use sqlx::PgPool;
use uuid::Uuid;

use crate::error::{AppError, AppResult};
use crate::models::document::{Document, DocumentStatus};
use crate::repositories::document_repo;
use crate::schemas::document::{
    ArchiveRequest, CreateDocumentRequest, DocumentFilter, ReactivateRequest,
    UpdateDocumentRequest,
};

pub async fn create(db: &PgPool, req: CreateDocumentRequest) -> AppResult<Document> {
    document_repo::create(
        db,
        req.title.trim().to_string(),
        req.document_type_id,
        req.committee_id,
        req.period,
        req.document_date,
        req.author_person_id,
        req.responsible_person_id,
        req.location_id,
        req.confidentiality,
        req.body_md,
        req.notes,
        req.code,
    )
    .await
}

pub async fn get(db: &PgPool, id: Uuid) -> AppResult<(Document, Option<Uuid>)> {
    let doc = document_repo::find_by_id(db, id).await?
        .ok_or_else(|| AppError::not_found("NOT_FOUND", "Documento no encontrado"))?;
    let loan = document_repo::find_active_loan_id(db, id).await?;
    Ok((doc, loan))
}

pub async fn update(db: &PgPool, id: Uuid, req: UpdateDocumentRequest) -> AppResult<Document> {
    let current = document_repo::find_by_id(db, id).await?
        .ok_or_else(|| AppError::not_found("NOT_FOUND", "Documento no encontrado"))?;

    // Validación de coherencia si el nuevo estado resultante queda 'archived' sin ubicación
    let resulting_location = match req.location_id {
        Some(v) => v,
        None => current.location_id,
    };
    if current.status == DocumentStatus::Archived && resulting_location.is_none() {
        return Err(AppError::unprocessable(
            "ARCHIVED_NEEDS_LOCATION",
            "Un documento archivado requiere location_id",
        ));
    }

    document_repo::update(db, id, current, &req).await
}

pub async fn list(db: &PgPool, f: DocumentFilter) -> AppResult<(Vec<(Document, Option<Uuid>)>, i64)> {
    document_repo::list(db, &f).await
}

pub async fn archive(db: &PgPool, id: Uuid, req: ArchiveRequest) -> AppResult<Document> {
    let current = document_repo::find_by_id(db, id).await?
        .ok_or_else(|| AppError::not_found("NOT_FOUND", "Documento no encontrado"))?;

    match current.status {
        DocumentStatus::Archived => {
            return Err(AppError::conflict(
                "ALREADY_ARCHIVED",
                "El documento ya está archivado",
            ));
        }
        DocumentStatus::Retired => {
            return Err(AppError::unprocessable(
                "USE_REACTIVATE",
                "Un documento retirado debe reactivarse, no archivarse",
            ));
        }
        DocumentStatus::PendingArchive | DocumentStatus::Missing => {}
    }

    document_repo::set_status(db, id, DocumentStatus::Archived, Some(req.location_id)).await
}

pub async fn mark_missing(db: &PgPool, id: Uuid) -> AppResult<Document> {
    let current = document_repo::find_by_id(db, id).await?
        .ok_or_else(|| AppError::not_found("NOT_FOUND", "Documento no encontrado"))?;

    if current.status == DocumentStatus::Missing {
        return Err(AppError::conflict("ALREADY_MISSING", "Ya está marcado como faltante"));
    }
    if current.status == DocumentStatus::Retired {
        return Err(AppError::unprocessable(
            "RETIRED_CANNOT_BE_MISSING",
            "Un documento retirado no puede pasar a faltante",
        ));
    }
    if document_repo::has_active_loan(db, id).await? {
        return Err(AppError::conflict(
            "ACTIVE_LOAN",
            "No se puede marcar faltante con préstamo activo",
        ));
    }

    document_repo::set_status(db, id, DocumentStatus::Missing, None).await
}

pub async fn retire(db: &PgPool, id: Uuid) -> AppResult<Document> {
    let current = document_repo::find_by_id(db, id).await?
        .ok_or_else(|| AppError::not_found("NOT_FOUND", "Documento no encontrado"))?;

    if current.status == DocumentStatus::Retired {
        return Err(AppError::conflict("ALREADY_RETIRED", "Ya está retirado"));
    }
    if document_repo::has_active_loan(db, id).await? {
        return Err(AppError::conflict(
            "ACTIVE_LOAN",
            "No se puede retirar con préstamo activo",
        ));
    }

    document_repo::set_status(db, id, DocumentStatus::Retired, None).await
}

pub async fn reactivate(db: &PgPool, id: Uuid, req: ReactivateRequest) -> AppResult<Document> {
    let current = document_repo::find_by_id(db, id).await?
        .ok_or_else(|| AppError::not_found("NOT_FOUND", "Documento no encontrado"))?;

    if current.status != DocumentStatus::Retired && current.status != DocumentStatus::Missing {
        return Err(AppError::unprocessable(
            "INVALID_STATE",
            "Solo documentos retirados o faltantes pueden reactivarse",
        ));
    }

    document_repo::set_status(db, id, DocumentStatus::Archived, Some(req.location_id)).await
}

pub async fn soft_delete(db: &PgPool, id: Uuid) -> AppResult<()> {
    if document_repo::has_active_loan(db, id).await? {
        return Err(AppError::conflict(
            "ACTIVE_LOAN",
            "No se puede eliminar con préstamo activo",
        ));
    }
    document_repo::soft_delete(db, id).await
}