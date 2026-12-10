use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppError;
use crate::repositories::document_version_repo::{
    DocumentVersionRepository, DocumentVersionWithRelations,
};
use crate::schemas::document_version::CreateDocumentVersionRequest;

pub struct DocumentVersionService;

impl DocumentVersionService {
    pub async fn list(
        db: &PgPool,
        document_id: Uuid,
    ) -> Result<Vec<DocumentVersionWithRelations>, AppError> {
        ensure_document_alive(db, document_id).await?;
        Ok(DocumentVersionRepository::list_for_document(db, document_id).await?)
    }

    pub async fn get(
        db: &PgPool,
        document_id: Uuid,
        version_number: i32,
    ) -> Result<DocumentVersionWithRelations, AppError> {
        ensure_document_alive(db, document_id).await?;
        DocumentVersionRepository::find_by_version_number(db, document_id, version_number)
            .await?
            .ok_or_else(|| {
                AppError::not_found("VERSION_NOT_FOUND", "Versión no encontrada")
            })
    }

    pub async fn create(
        db: &PgPool,
        document_id: Uuid,
        admin_id: Uuid,
        req: CreateDocumentVersionRequest,
    ) -> Result<DocumentVersionWithRelations, AppError> {
        let title = req.title.trim().to_owned();
        if title.is_empty() {
            return Err(AppError::unprocessable(
                "TITLE_REQUIRED",
                "title no puede estar vacío",
            ));
        }

        let body_md = req.body_md;
        let change_summary = req
            .change_summary
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .map(str::to_owned);

        let mut tx = db.begin().await?;

        // Lock del doc + lectura de estado actual (title, body_md, current_version)
        let row: Option<(String, Option<String>, i32)> = sqlx::query_as(
            r#"
            SELECT title,
                   body_md,
                   COALESCE(current_version, 0)
              FROM documents
             WHERE id = $1 AND deleted_at IS NULL
             FOR UPDATE
            "#,
        )
        .bind(document_id)
        .fetch_optional(&mut *tx)
        .await?;

        let (cur_title, cur_body, cur_version) = row.ok_or_else(|| {
            AppError::not_found("DOCUMENT_NOT_FOUND", "Documento no encontrado")
        })?;

        // Sin cambios reales → 409
        if cur_title == title && cur_body == body_md {
            return Err(AppError::conflict(
                "NO_CHANGE",
                "El título y body_md no cambiaron respecto a la versión actual",
            ));
        }

        // Próximo número: tomamos max(MAX(version_number), current_version) + 1
        // para cubrir tanto data migrada como el caso normal.
        let max_existing: i32 = sqlx::query_scalar(
            "SELECT COALESCE(MAX(version_number), 0) FROM document_versions WHERE document_id = $1",
        )
        .bind(document_id)
        .fetch_one(&mut *tx)
        .await?;

        let next_version = std::cmp::max(cur_version, max_existing) + 1;

        let version_id: Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO document_versions
                (document_id, version_number, title, body_md, change_summary, created_by)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id
            "#,
        )
        .bind(document_id)
        .bind(next_version)
        .bind(&title)
        .bind(&body_md)
        .bind(&change_summary)
        .bind(admin_id)
        .fetch_one(&mut *tx)
        .await?;

        sqlx::query(
            r#"
            UPDATE documents
               SET title           = $2,
                   body_md         = $3,
                   current_version = $4
             WHERE id = $1
            "#,
        )
        .bind(document_id)
        .bind(&title)
        .bind(&body_md)
        .bind(next_version)
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;

        DocumentVersionRepository::find_by_id(db, version_id)
            .await?
            .ok_or_else(|| {
                AppError::not_found("VERSION_NOT_FOUND", "Versión no encontrada")
            })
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