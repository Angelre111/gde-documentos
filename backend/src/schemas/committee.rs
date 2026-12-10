use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::models::committee::{CommitteeStatus, CommitteeKind};

// ---------- Committee ----------

#[derive(Debug, Deserialize)]
pub struct CreateCommitteeRequest {
    pub kind_id: Uuid,
    pub name: String,
    pub period: String,
    pub coordinator_id: Option<Uuid>,
    pub start_date: Option<NaiveDate>,
    pub end_date: Option<NaiveDate>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateCommitteeRequest {
    pub kind_id: Option<Uuid>,
    pub name: Option<String>,
    pub period: Option<String>,
    pub coordinator_id: Option<Uuid>,
    pub start_date: Option<NaiveDate>,
    pub end_date: Option<NaiveDate>,
    pub notes: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct CommitteeListQuery {
    pub kind_id: Option<Uuid>,
    pub status: Option<CommitteeStatus>,
    pub period: Option<String>,
    pub q: Option<String>,
    pub include_deleted: Option<bool>,
}

#[derive(Debug, Serialize)]
pub struct CommitteeMemberResponse {
    pub committee_id: Uuid,
    pub person_id: Uuid,
    pub person_name: Option<String>,
    pub role: Option<String>,
    pub joined_at: Option<NaiveDate>,
}

#[derive(Debug, Serialize)]
pub struct CommitteeResponse {
    pub id: Uuid,
    pub kind_id: Uuid,
    pub kind_name: Option<String>,
    pub name: String,
    pub period: String,
    pub coordinator_id: Option<Uuid>,
    pub coordinator_name: Option<String>,
    pub status: CommitteeStatus,
    pub start_date: Option<NaiveDate>,
    pub end_date: Option<NaiveDate>,
    pub notes: Option<String>,
    pub member_count: i64,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// ---------- Members ----------

#[derive(Debug, Deserialize)]
pub struct AddMemberRequest {
    pub person_id: Uuid,
    pub role: Option<String>,
    pub joined_at: Option<NaiveDate>,
}

// ---------- Committee Kinds (catálogo) ----------

#[derive(Debug, Deserialize)]
pub struct CreateCommitteeKindRequest {
    pub name: String,
}

#[derive(Debug, Deserialize)]
pub struct UpdateCommitteeKindRequest {
    pub name: Option<String>,
    pub active: Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct CommitteeKindListQuery {
    pub q: Option<String>,
    pub include_inactive: Option<bool>,
    pub include_deleted: Option<bool>,
}

#[derive(Debug, Serialize)]
pub struct CommitteeKindResponse {
    pub id: Uuid,
    pub name: String,
    pub active: bool,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<CommitteeKind> for CommitteeKindResponse {
    fn from(k: CommitteeKind) -> Self {
        Self {
            id: k.id,
            name: k.name,
            active: k.active,
            deleted_at: k.deleted_at,
            created_at: k.created_at,
            updated_at: k.updated_at,
        }
    }
}