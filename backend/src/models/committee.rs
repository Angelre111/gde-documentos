use chrono::{DateTime, NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "committee_status", rename_all = "snake_case")]
#[serde(rename_all = "snake_case")]
pub enum CommitteeStatus {
    Active,
    Inactive,
}

impl CommitteeStatus {
    pub fn as_str(&self) -> &'static str {
        match self {
            Self::Active => "active",
            Self::Inactive => "inactive",
        }
    }
    pub fn toggle(&self) -> Self {
        match self {
            Self::Active => Self::Inactive,
            Self::Inactive => Self::Active,
        }
    }
}

#[derive(Debug, Clone, FromRow)]
pub struct Committee {
    pub id: Uuid,
    pub kind_id: Uuid,
    pub name: String,
    pub period: String,
    pub coordinator_id: Option<Uuid>,
    pub status: CommitteeStatus,
    pub start_date: Option<NaiveDate>,
    pub end_date: Option<NaiveDate>,
    pub notes: Option<String>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow)]
pub struct CommitteeKind {
    pub id: Uuid,
    pub name: String,
    pub active: bool,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow)]
pub struct CommitteeMember {
    pub committee_id: Uuid,
    pub person_id: Uuid,
    pub role: Option<String>,
    pub joined_at: Option<NaiveDate>,
}