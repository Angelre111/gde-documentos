use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppError;
use crate::models::intake::IntakeStatus;
use crate::repositories::intake_repo::{IntakeItemWithRelations, IntakeRepository};
use crate::schemas::intake::{
    CloseIntakeItemRequest, CreateIntakeItemRequest, DiscardIntakeItemRequest,
    UpdateIntakeItemRequest,
};

pub struct IntakeService;

impl IntakeService {
    pub async fn create(
        db: &PgPool,
        req: CreateIntakeItemRequest,
    ) -> Result<IntakeItemWithRelations, AppError> {
        let description = req.description.trim().to_owned();
        if description.is_empty() {
            return Err(AppError::unprocessable(
                "DESCRIPTION_REQUIRED",
                "description no puede estar vacío",
            ));
        }

        let has_person = req.delivered_by_person_id.is_some();
        let has_text = req
            .delivered_by_text
            .as_deref()
            .map(str::trim)
            .map(|s| !s.is_empty())
            .unwrap_or(false);
        if !has_person && !has_text {
            return Err(AppError::unprocessable(
                "DELIVERER_REQUIRED",
                "Se requiere delivered_by_person_id o delivered_by_text",
            ));
        }

        let text = req.delivered_by_text.map(|s| s.trim().to_owned());

        Ok(IntakeRepository::create(
            db,
            description,
            req.delivered_by_person_id,
            text,
            req.due_at,
            req.target_document_type_id,
        )
        .await?)
    }

    pub async fn update(
        db: &PgPool,
        id: Uuid,
        req: UpdateIntakeItemRequest,
    ) -> Result<IntakeItemWithRelations, AppError> {
        let item = IntakeRepository::find_by_id(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado"))?;

        if req.status.is_none() && req.description.is_none() {
            return Err(AppError::unprocessable(
                "NO_FIELDS",
                "Nada que actualizar",
            ));
        }

        // 1. Cambio de descripción (independiente del status)
        if let Some(new_desc) = req.description.as_ref() {
            let trimmed = new_desc.trim();
            if trimmed.is_empty() {
                return Err(AppError::unprocessable(
                    "DESCRIPTION_REQUIRED",
                    "description no puede estar vacío",
                ));
            }
        }

        // 2. Cambio de status: solo received → in_progress vía PATCH.
        //    Otras transiciones van por /close o /discard.
        if let Some(target) = req.status {
            if target == item.status {
                return Err(AppError::conflict(
                    "NO_OP",
                    "El ítem ya tiene ese status",
                ));
            }
            if item.status.is_terminal() {
                return Err(AppError::conflict(
                    "ITEM_TERMINAL",
                    format!(
                        "El ítem está en estado terminal '{}'",
                        item.status.as_str()
                    ),
                ));
            }
            if !(item.status == IntakeStatus::Received
                && target == IntakeStatus::InProgress)
            {
                return Err(AppError::conflict(
                    "INVALID_TRANSITION",
                    format!(
                        "Transición no permitida por PATCH: {} → {}",
                        item.status.as_str(),
                        target.as_str()
                    ),
                ));
            }
        }

        // Aplicar description primero si vino
        let mut current = item;
        if let Some(new_desc) = req.description {
            current = IntakeRepository::update_description(db, id, new_desc.trim().to_owned())
                .await?
                .ok_or_else(|| {
                    AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado")
                })?;
        }

        if let Some(target) = req.status {
            current = IntakeRepository::update_status(db, id, target, None, None, false)
                .await?
                .ok_or_else(|| {
                    AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado")
                })?;
        }

        Ok(current)
    }

    pub async fn close(
        db: &PgPool,
        id: Uuid,
        req: CloseIntakeItemRequest,
    ) -> Result<IntakeItemWithRelations, AppError> {
        let item = IntakeRepository::find_by_id(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado"))?;

        if item.status.is_terminal() {
            return Err(AppError::conflict(
                "ITEM_TERMINAL",
                format!(
                    "El ítem está en estado terminal '{}'",
                    item.status.as_str()
                ),
            ));
        }

        let note = req
            .resolution_note
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_owned);

        if note.is_none() && req.linked_document_id.is_none() {
            return Err(AppError::unprocessable(
                "CLOSE_REQUIRES_RESOLUTION",
                "Se requiere linked_document_id o resolution_note",
            ));
        }

        IntakeRepository::update_status(
            db,
            id,
            IntakeStatus::Closed,
            note,
            req.linked_document_id,
            true, // set closed_at
        )
        .await?
        .ok_or_else(|| AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado"))
    }

    pub async fn discard(
        db: &PgPool,
        id: Uuid,
        req: DiscardIntakeItemRequest,
    ) -> Result<IntakeItemWithRelations, AppError> {
        let item = IntakeRepository::find_by_id(db, id)
            .await?
            .ok_or_else(|| AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado"))?;

        if item.status.is_terminal() {
            return Err(AppError::conflict(
                "ITEM_TERMINAL",
                format!(
                    "El ítem está en estado terminal '{}'",
                    item.status.as_str()
                ),
            ));
        }

        let note = req.resolution_note.trim();
        if note.is_empty() {
            return Err(AppError::unprocessable(
                "DISCARD_REQUIRES_NOTE",
                "resolution_note es obligatorio al descartar",
            ));
        }

        IntakeRepository::update_status(
            db,
            id,
            IntakeStatus::Discarded,
            Some(note.to_owned()),
            None,
            false, // closed_at queda NULL
        )
        .await?
        .ok_or_else(|| AppError::not_found("INTAKE_NOT_FOUND", "Ítem no encontrado"))
    }
}