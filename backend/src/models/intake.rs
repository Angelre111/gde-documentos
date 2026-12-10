use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "intake_status", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum IntakeStatus {
    Received,
    InProgress,
    Closed,
    Discarded,
}

impl IntakeStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            IntakeStatus::Received => "received",
            IntakeStatus::InProgress => "in_progress",
            IntakeStatus::Closed => "closed",
            IntakeStatus::Discarded => "discarded",
        }
    }

    pub fn is_terminal(&self) -> bool {
        matches!(self, IntakeStatus::Closed | IntakeStatus::Discarded)
    }
}

#[derive(Debug, Clone, FromRow)]
pub struct IntakeItem {
    pub id: Uuid,
    pub description: String,
    pub delivered_by_person_id: Option<Uuid>,
    pub delivered_by_text: Option<String>,
    pub received_at: DateTime<Utc>,
    pub due_at: Option<DateTime<Utc>>,
    pub status: IntakeStatus,
    pub target_document_type_id: Option<Uuid>,
    pub linked_document_id: Option<Uuid>,
    pub resolution_note: Option<String>,
    pub closed_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}