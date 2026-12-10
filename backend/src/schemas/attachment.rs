use chrono::{DateTime, Utc};
use serde::Serialize;
use uuid::Uuid;

use crate::models::attachment::Attachment;

#[derive(Debug, Serialize)]
pub struct AttachmentResponse {
    pub id: Uuid,
    pub document_id: Uuid,
    pub file_name: String,
    pub mime_type: String,
    pub size_bytes: i64,
    pub checksum_sha256: Option<String>,
    pub created_at: DateTime<Utc>,
}

impl From<Attachment> for AttachmentResponse {
    fn from(a: Attachment) -> Self {
        Self {
            id: a.id,
            document_id: a.document_id,
            file_name: a.file_name,
            mime_type: a.mime_type,
            size_bytes: a.size_bytes,
            checksum_sha256: a.checksum_sha256,
            created_at: a.created_at,
        }
    }
}