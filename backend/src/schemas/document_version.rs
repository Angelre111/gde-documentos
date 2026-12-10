use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::repositories::document_version_repo::DocumentVersionWithRelations;

#[derive(Debug, Deserialize)]
pub struct CreateDocumentVersionRequest {
    pub title: String,
    pub body_md: Option<String>,
    pub change_summary: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct DocumentVersionResponse {
    pub id: Uuid,
    pub document_id: Uuid,
    pub version_number: i32,
    pub title: String,
    pub body_md: Option<String>,
    pub change_summary: Option<String>,
    pub created_by: Option<Uuid>,
    pub created_by_email: Option<String>,
    pub created_at: DateTime<Utc>,
}

impl From<DocumentVersionWithRelations> for DocumentVersionResponse {
    fn from(v: DocumentVersionWithRelations) -> Self {
        Self {
            id: v.id,
            document_id: v.document_id,
            version_number: v.version_number,
            title: v.title,
            body_md: v.body_md,
            change_summary: v.change_summary,
            created_by: v.created_by,
            created_by_email: v.created_by_email,
            created_at: v.created_at,
        }
    }
}