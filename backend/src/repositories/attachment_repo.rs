use sqlx::PgPool;
use uuid::Uuid;

use crate::models::attachment::Attachment;

pub struct AttachmentRepository;

const COLUMNS: &str =
    "id, document_id, file_name, mime_type, size_bytes, storage_path, checksum_sha256, created_at";

impl AttachmentRepository {
    pub async fn list_by_document(
        db: &PgPool,
        document_id: Uuid,
    ) -> Result<Vec<Attachment>, sqlx::Error> {
        let sql = format!(
            "SELECT {COLUMNS} FROM attachments WHERE document_id = $1 ORDER BY created_at DESC"
        );
        sqlx::query_as::<_, Attachment>(&sql)
            .bind(document_id)
            .fetch_all(db)
            .await
    }

    pub async fn find_by_id(db: &PgPool, id: Uuid) -> Result<Option<Attachment>, sqlx::Error> {
        let sql = format!("SELECT {COLUMNS} FROM attachments WHERE id = $1");
        sqlx::query_as::<_, Attachment>(&sql)
            .bind(id)
            .fetch_optional(db)
            .await
    }

    pub async fn create(
        db: &PgPool,
        document_id: Uuid,
        file_name: String,
        mime_type: String,
        size_bytes: i64,
        storage_path: String,
        checksum_sha256: Option<String>,
    ) -> Result<Attachment, sqlx::Error> {
        let sql = format!(
            "INSERT INTO attachments (document_id, file_name, mime_type, size_bytes, storage_path, checksum_sha256)
             VALUES ($1, $2, $3, $4, $5, $6) RETURNING {COLUMNS}"
        );
        sqlx::query_as::<_, Attachment>(&sql)
            .bind(document_id)
            .bind(file_name)
            .bind(mime_type)
            .bind(size_bytes)
            .bind(storage_path)
            .bind(checksum_sha256)
            .fetch_one(db)
            .await
    }

    pub async fn delete(db: &PgPool, id: Uuid) -> Result<u64, sqlx::Error> {
        let r = sqlx::query("DELETE FROM attachments WHERE id = $1")
            .bind(id)
            .execute(db)
            .await?;
        Ok(r.rows_affected())
    }
}