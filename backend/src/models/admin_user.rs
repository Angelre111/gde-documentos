use chrono::{DateTime, Utc};
use serde::Serialize;
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct AdminUser {
    pub id:             Uuid,
    pub email:          String,
    pub password_hash:  String,
    pub twofa_secret:   Option<String>,
    pub twofa_enabled:  bool,
    pub last_login_at:  Option<DateTime<Utc>>,
    pub created_at:     DateTime<Utc>,
    pub updated_at:     DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct AdminUserPublic {
    pub id:            Uuid,
    pub email:         String,
    pub twofa_enabled: bool,
    pub last_login_at: Option<DateTime<Utc>>,
}

impl From<AdminUser> for AdminUserPublic {
    fn from(u: AdminUser) -> Self {
        Self {
            id:            u.id,
            email:         u.email,
            twofa_enabled: u.twofa_enabled,
            last_login_at: u.last_login_at,
        }
    }
}