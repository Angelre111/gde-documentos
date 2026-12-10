use chrono::NaiveDate;
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use validator::Validate;

use crate::models::document::{
    ConfidentialityLevel, Document, DocumentStatus,
};

// ---------- Requests ----------

#[derive(Debug, Deserialize, Validate)]
pub struct CreateDocumentRequest {
    #[validate(length(min = 1, message = "title requerido"))]
    pub title: String,
    pub document_type_id:      Uuid,
    pub committee_id:          Option<Uuid>,
    pub period:                Option<String>,
    pub document_date:         Option<NaiveDate>,
    pub author_person_id:      Option<Uuid>,
    pub responsible_person_id: Option<Uuid>,
    pub location_id:           Option<Uuid>,
    pub confidentiality:       Option<ConfidentialityLevel>,
    pub body_md:               Option<String>,
    pub notes:                 Option<String>,
    pub code:                  Option<String>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdateDocumentRequest {
    #[validate(length(min = 1, message = "title no puede ser vacío"))]
    pub title:                 Option<String>,
    pub document_type_id:      Option<Uuid>,
    pub committee_id:          Option<Option<Uuid>>,
    pub period:                Option<Option<String>>,
    pub document_date:         Option<Option<NaiveDate>>,
    pub author_person_id:      Option<Option<Uuid>>,
    pub responsible_person_id: Option<Option<Uuid>>,
    pub location_id:           Option<Option<Uuid>>,
    pub confidentiality:       Option<ConfidentialityLevel>,
    pub notes:                 Option<Option<String>>,
}

#[derive(Debug, Deserialize)]
pub struct ArchiveRequest {
    pub location_id: Uuid,
}

#[derive(Debug, Deserialize)]
pub struct ReactivateRequest {
    pub location_id: Uuid,
}

// ---------- Query ----------

#[derive(Debug, Deserialize)]
pub struct DocumentListQuery {
    pub q:                Option<String>,
    pub status:           Option<DocumentStatus>,
    pub document_type_id: Option<Uuid>,
    pub committee_id:     Option<Uuid>,
    pub location_id:      Option<Uuid>,
    pub period:           Option<String>,
    #[serde(default = "default_page")]
    pub page:             u32,
    #[serde(default = "default_per_page")]
    pub per_page:         u32,
}

fn default_page() -> u32 { 1 }
fn default_per_page() -> u32 { 25 }

pub struct DocumentFilter {
    pub q:                Option<String>,
    pub status:           Option<DocumentStatus>,
    pub document_type_id: Option<Uuid>,
    pub committee_id:     Option<Uuid>,
    pub location_id:      Option<Uuid>,
    pub period:           Option<String>,
    pub page:             u32,
    pub per_page:         u32,
}

impl DocumentListQuery {
    pub fn into_filter(self) -> DocumentFilter {
        DocumentFilter {
            q:                self.q.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()),
            status:           self.status,
            document_type_id: self.document_type_id,
            committee_id:     self.committee_id,
            location_id:      self.location_id,
            period:           self.period.map(|s| s.trim().to_string()).filter(|s| !s.is_empty()),
            page:             self.page.max(1),
            per_page:         self.per_page.clamp(1, 100),
        }
    }
}

// ---------- Responses ----------

#[derive(Debug, Serialize)]
pub struct DocumentResponse {
    pub id:                    Uuid,
    pub code:                  Option<String>,
    pub title:                 String,
    pub document_type_id:      Uuid,
    pub committee_id:          Option<Uuid>,
    pub period:                Option<String>,
    pub document_date:         Option<NaiveDate>,
    pub author_person_id:      Option<Uuid>,
    pub responsible_person_id: Option<Uuid>,
    pub location_id:           Option<Uuid>,
    pub confidentiality:       ConfidentialityLevel,
    pub status:                DocumentStatus,
    pub display_status:        String,
    pub has_active_loan:       bool,
    pub active_loan_id:        Option<Uuid>,
    pub current_version:       i32,
    pub body_md:               Option<String>,
    pub notes:                 Option<String>,
    pub created_at:            chrono::DateTime<chrono::Utc>,
    pub updated_at:            chrono::DateTime<chrono::Utc>,
}

impl DocumentResponse {
    pub fn from_row(doc: Document, active_loan_id: Option<Uuid>) -> Self {
        let has_active_loan = active_loan_id.is_some();
        let display_status = if has_active_loan {
            "loaned".to_string()
        } else {
            match doc.status {
                DocumentStatus::PendingArchive => "pending_archive",
                DocumentStatus::Archived       => "archived",
                DocumentStatus::Missing        => "missing",
                DocumentStatus::Retired        => "retired",
            }
            .to_string()
        };
        Self {
            id:                    doc.id,
            code:                  doc.code,
            title:                 doc.title,
            document_type_id:      doc.document_type_id,
            committee_id:          doc.committee_id,
            period:                doc.period,
            document_date:         doc.document_date,
            author_person_id:      doc.author_person_id,
            responsible_person_id: doc.responsible_person_id,
            location_id:           doc.location_id,
            confidentiality:       doc.confidentiality,
            status:                doc.status,
            display_status,
            has_active_loan,
            active_loan_id,
            current_version:       doc.current_version,
            body_md:               doc.body_md,
            notes:                 doc.notes,
            created_at:            doc.created_at,
            updated_at:            doc.updated_at,
        }
    }
}

#[derive(Debug, Serialize)]
pub struct PaginationMeta {
    pub page:     u32,
    pub per_page: u32,
    pub total:    i64,
}

#[derive(Debug, Serialize)]
pub struct DocumentListResponse {
    pub data: Vec<DocumentResponse>,
    pub meta: PaginationMeta,
}