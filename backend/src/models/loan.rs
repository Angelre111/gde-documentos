use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "loan_status", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum LoanStatus {
    Active,
    Returned,
    Cancelled,
}

#[derive(Debug, Clone, FromRow)]
pub struct Loan {
    pub id: Uuid,
    pub document_id: Uuid,
    pub borrower_person_id: Uuid,
    pub loaned_at: DateTime<Utc>,
    pub due_at: DateTime<Utc>,
    pub returned_at: Option<DateTime<Utc>>,
    pub status: LoanStatus,
    pub authorization_note: Option<String>,
    pub notes: Option<String>,
    pub created_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl Loan {
    /// `overdue` es derivado, no persistido: `active` + `due_at < now()`.
    pub fn is_overdue(&self, now: DateTime<Utc>) -> bool {
        matches!(self.status, LoanStatus::Active) && self.due_at < now
    }

    /// Status de presentación — lo que consume el front en `display_status`.
    pub fn display_status(&self, now: DateTime<Utc>) -> &'static str {
        if self.is_overdue(now) {
            "overdue"
        } else {
            match self.status {
                LoanStatus::Active => "active",
                LoanStatus::Returned => "returned",
                LoanStatus::Cancelled => "cancelled",
            }
        }
    }
}