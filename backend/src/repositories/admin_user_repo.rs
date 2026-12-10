use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppResult;
use crate::models::admin_user::AdminUser;

const COLUMNS: &str = "id, email, password_hash, twofa_secret, twofa_enabled, \
                       last_login_at, created_at, updated_at";

pub async fn find_by_email(db: &PgPool, email: &str) -> AppResult<Option<AdminUser>> {
    let sql = format!("SELECT {COLUMNS} FROM admin_users WHERE email = $1");
    let row = sqlx::query_as::<_, AdminUser>(&sql)
        .bind(email)
        .fetch_optional(db)
        .await?;
    Ok(row)
}

pub async fn find_by_id(db: &PgPool, id: Uuid) -> AppResult<Option<AdminUser>> {
    let sql = format!("SELECT {COLUMNS} FROM admin_users WHERE id = $1");
    let row = sqlx::query_as::<_, AdminUser>(&sql)
        .bind(id)
        .fetch_optional(db)
        .await?;
    Ok(row)
}

pub async fn touch_last_login(db: &PgPool, id: Uuid) -> AppResult<()> {
    sqlx::query("UPDATE admin_users SET last_login_at = now() WHERE id = $1")
        .bind(id)
        .execute(db)
        .await?;
    Ok(())
}