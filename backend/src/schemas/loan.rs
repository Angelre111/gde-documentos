use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::models::loan::LoanStatus;
use crate::repositories::loan_repo::LoanWithRelations;

#[derive(Debug, Deserialize)]
pub struct CreateLoanRequest {
    pub document_id: Uuid,
    pub borrower_person_id: Uuid,
    pub due_at: DateTime<Utc>,
    pub authorization_note: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct ReturnLoanRequest {
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CancelLoanRequest {
    pub reason: String,
}

#[derive(Debug, Deserialize)]
pub struct LoanListQuery {
    pub status: Option<LoanStatus>,
    pub overdue: Option<bool>,
    pub borrower_id: Option<Uuid>,
    pub document_id: Option<Uuid>,
}

#[derive(Debug, Serialize)]
pub struct LoanResponse {
    pub id: Uuid,
    pub document_id: Uuid,
    pub document_code: Option<String>,
    pub document_title: Option<String>,
    pub borrower_person_id: Uuid,
    pub borrower_name: Option<String>,
    pub loaned_at: DateTime<Utc>,
    pub due_at: DateTime<Utc>,
    pub returned_at: Option<DateTime<Utc>>,
    pub status: LoanStatus,
    pub display_status: &'static str,
    pub authorization_note: Option<String>,
    pub notes: Option<String>,
    pub created_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<LoanWithRelations> for LoanResponse {
    fn from(l: LoanWithRelations) -> Self {
        let now = Utc::now();
        let display_status = if matches!(l.status, LoanStatus::Active) && l.due_at < now {
            "overdue"
        } else {
            match l.status {
                LoanStatus::Active => "active",
                LoanStatus::Returned => "returned",
                LoanStatus::Cancelled => "cancelled",
            }
        };
        Self {
            id: l.id,
            document_id: l.document_id,
            document_code: l.document_code,
            document_title: l.document_title,
            borrower_person_id: l.borrower_person_id,
            borrower_name: l.borrower_name,
            loaned_at: l.loaned_at,
            due_at: l.due_at,
            returned_at: l.returned_at,
            status: l.status,
            display_status,
            authorization_note: l.authorization_note,
            notes: l.notes,
            created_by: l.created_by,
            created_at: l.created_at,
            updated_at: l.updated_at,
        }
    }
}