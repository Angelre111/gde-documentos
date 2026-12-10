use sha2::{Digest, Sha256};
use sqlx::PgPool;
use uuid::Uuid;

use crate::config::Config;
use crate::error::AppError;
use crate::models::attachment::Attachment;
use crate::repositories::attachment_repo::AttachmentRepository;
use crate::services::storage_service::StorageService;

pub const MAX_SIZE_BYTES: usize = 10 * 1024 * 1024;

pub struct AttachmentService;

impl AttachmentService {
    pub async fn list(db: &PgPool, document_id: Uuid) -> Result<Vec<Attachment>, AppError> {
        ensure_document_alive(db, document_id).await?;
        Ok(AttachmentRepository::list_by_document(db, document_id).await?)
    }

    pub async fn upload(
        db: &PgPool,
        cfg: &Config,
        document_id: Uuid,
        file_name: String,
        mime_type: String,
        bytes: Vec<u8>,
    ) -> Result<Attachment, AppError> {
        ensure_document_alive(db, document_id).await?;

        let size = bytes.len();
        if size == 0 {
            return Err(AppError::unprocessable("FILE_EMPTY", "Archivo vacío"));
        }
        if size > MAX_SIZE_BYTES {
            return Err(AppError::unprocessable(
                "FILE_TOO_LARGE",
                format!("Máximo {} MB", MAX_SIZE_BYTES / 1024 / 1024),
            ));
        }
        if mime_type.trim().is_empty() {
            return Err(AppError::unprocessable("MIME_REQUIRED", "Falta Content-Type"));
        }

        let safe_name = sanitize_file_name(&file_name)?;

        let checksum = {
            let mut h = Sha256::new();
            h.update(&bytes);
            hex::encode(h.finalize())
        };

        let storage_path = format!("{}/{}__{}", document_id, Uuid::new_v4(), safe_name);

        StorageService::upload(cfg, &storage_path, bytes, &mime_type).await?;

        let inserted = AttachmentRepository::create(
            db,
            document_id,
            safe_name,
            mime_type,
            size as i64,
            storage_path.clone(),
            Some(checksum),
        )
        .await;

        match inserted {
            Ok(a) => Ok(a),
            Err(e) => {
                // Rollback best-effort para no dejar huérfano en storage
                let _ = StorageService::delete(cfg, &storage_path).await;
                Err(e.into())
            }
        }
    }

    pub async fn download(
        db: &PgPool,
        cfg: &Config,
        attachment_id: Uuid,
    ) -> Result<(Attachment, Vec<u8>), AppError> {
        let a = AttachmentRepository::find_by_id(db, attachment_id)
            .await?
            .ok_or_else(|| AppError::not_found("ATTACHMENT_NOT_FOUND", "Adjunto no encontrado"))?;
        let bytes = StorageService::download(cfg, &a.storage_path).await?;
        Ok((a, bytes))
    }

    pub async fn delete(db: &PgPool, cfg: &Config, attachment_id: Uuid) -> Result<(), AppError> {
        let a = AttachmentRepository::find_by_id(db, attachment_id)
            .await?
            .ok_or_else(|| AppError::not_found("ATTACHMENT_NOT_FOUND", "Adjunto no encontrado"))?;

        StorageService::delete(cfg, &a.storage_path).await?;

        let n = AttachmentRepository::delete(db, attachment_id).await?;
        if n == 0 {
            return Err(AppError::not_found(
                "ATTACHMENT_NOT_FOUND",
                "Adjunto no encontrado",
            ));
        }
        Ok(())
    }
}

async fn ensure_document_alive(db: &PgPool, id: Uuid) -> Result<(), AppError> {
    let n: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM documents WHERE id = $1 AND deleted_at IS NULL",
    )
    .bind(id)
    .fetch_one(db)
    .await?;
    if n == 0 {
        return Err(AppError::not_found(
            "DOCUMENT_NOT_FOUND",
            "Documento no encontrado",
        ));
    }
    Ok(())
}

fn sanitize_file_name(raw: &str) -> Result<String, AppError> {
    let base = raw.rsplit(&['/', '\\'][..]).next().unwrap_or("");
    let trimmed = base.trim();
    if trimmed.is_empty() || trimmed == "." || trimmed == ".." {
        return Err(AppError::unprocessable(
            "FILE_NAME_INVALID",
            "Nombre de archivo inválido",
        ));
    }
    if trimmed.len() > 255 {
        return Err(AppError::unprocessable(
            "FILE_NAME_TOO_LONG",
            "Nombre de archivo demasiado largo",
        ));
    }
    Ok(trimmed.to_owned())
}