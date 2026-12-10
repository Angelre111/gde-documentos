use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "document_status", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum DocumentStatus {
    PendingArchive,
    Archived,
    Missing,
    Retired,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "confidentiality_level", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum ConfidentialityLevel {
    Internal,
    DirectionOnly,
    NoExit,
}

#[derive(Debug, Clone, FromRow)]
pub struct Document {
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
    pub current_version:       i32,
    pub body_md:               Option<String>,
    pub notes:                 Option<String>,
    pub deleted_at:            Option<DateTime<Utc>>,
    pub created_at:            DateTime<Utc>,
    pub updated_at:            DateTime<Utc>,
}

#[derive(Debug, FromRow)]
pub struct DocumentWithTotal {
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
    pub current_version:       i32,
    pub body_md:               Option<String>,
    pub notes:                 Option<String>,
    pub deleted_at:            Option<DateTime<Utc>>,
    pub created_at:            DateTime<Utc>,
    pub updated_at:            DateTime<Utc>,
    pub active_loan_id:        Option<Uuid>,
    pub total:                 i64,
}

impl From<DocumentWithTotal> for (Document, Option<Uuid>) {
    fn from(r: DocumentWithTotal) -> Self {
        let loan = r.active_loan_id;
        (
            Document {
                id:                    r.id,
                code:                  r.code,
                title:                 r.title,
                document_type_id:      r.document_type_id,
                committee_id:          r.committee_id,
                period:                r.period,
                document_date:         r.document_date,
                author_person_id:      r.author_person_id,
                responsible_person_id: r.responsible_person_id,
                location_id:           r.location_id,
                confidentiality:       r.confidentiality,
                status:                r.status,
                current_version:       r.current_version,
                body_md:               r.body_md,
                notes:                 r.notes,
                deleted_at:            r.deleted_at,
                created_at:            r.created_at,
                updated_at:            r.updated_at,
            },
            loan,
        )
    }
}