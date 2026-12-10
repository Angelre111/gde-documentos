use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::models::intake::IntakeStatus;
use crate::repositories::intake_repo::IntakeItemWithRelations;

#[derive(Debug, Deserialize)]
pub struct CreateIntakeItemRequest {
    pub description: String,
    pub delivered_by_person_id: Option<Uuid>,
    pub delivered_by_text: Option<String>,
    pub due_at: Option<DateTime<Utc>>,
    pub target_document_type_id: Option<Uuid>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateIntakeItemRequest {
    pub status: Option<IntakeStatus>,
    pub description: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CloseIntakeItemRequest {
    pub linked_document_id: Option<Uuid>,
    pub resolution_note: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct DiscardIntakeItemRequest {
    pub resolution_note: String,
}

#[derive(Debug, Deserialize)]
pub struct IntakeListQuery {
    pub status: Option<IntakeStatus>,
    pub q: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct IntakeItemResponse {
    pub id: Uuid,
    pub description: String,
    pub delivered_by_person_id: Option<Uuid>,
    pub delivered_by_name: Option<String>,
    pub delivered_by_text: Option<String>,
    pub received_at: DateTime<Utc>,
    pub due_at: Option<DateTime<Utc>>,
    pub status: IntakeStatus,
    pub target_document_type_id: Option<Uuid>,
    pub target_document_type_name: Option<String>,
    pub linked_document_id: Option<Uuid>,
    pub linked_document_code: Option<String>,
    pub resolution_note: Option<String>,
    pub closed_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<IntakeItemWithRelations> for IntakeItemResponse {
    fn from(i: IntakeItemWithRelations) -> Self {
        Self {
            id: i.id,
            description: i.description,
            delivered_by_person_id: i.delivered_by_person_id,
            delivered_by_name: i.delivered_by_name,
            delivered_by_text: i.delivered_by_text,
            received_at: i.received_at,
            due_at: i.due_at,
            status: i.status,
            target_document_type_id: i.target_document_type_id,
            target_document_type_name: i.target_document_type_name,
            linked_document_id: i.linked_document_id,
            linked_document_code: i.linked_document_code,
            resolution_note: i.resolution_note,
            closed_at: i.closed_at,
            created_at: i.created_at,
            updated_at: i.updated_at,
        }
    }
}