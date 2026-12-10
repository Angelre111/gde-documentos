use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct DocumentType {
    pub id:          Uuid,
    pub name:        String,
    pub description: Option<String>,
    pub sort_order:  i32,
    pub active:      bool,
    pub deleted_at:  Option<DateTime<Utc>>,
    pub created_at:  DateTime<Utc>,
    pub updated_at:  DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct Location {
    pub id:         Uuid,
    pub name:       String,
    pub code:       Option<String>,
    pub parent_id:  Option<Uuid>,
    pub active:     bool,
    pub notes:      Option<String>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow, Serialize)]
pub struct Person {
    pub id:         Uuid,
    pub full_name:  String,
    pub role:       Option<String>,
    pub email:      Option<String>,
    pub phone:      Option<String>,
    pub active:     bool,
    pub notes:      Option<String>,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}