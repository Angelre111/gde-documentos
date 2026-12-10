use sqlx::PgPool;
use uuid::Uuid;

use crate::error::{AppError, AppResult};
use crate::models::admin_user::AdminUserPublic;
use crate::repositories::admin_user_repo;
use crate::utils::{jwt, password};

pub struct LoginOutcome {
    pub user:       AdminUserPublic,
    pub token:      String,
    pub expires_at: i64,
}

pub async fn login(
    db: &PgPool,
    jwt_secret: &str,
    jwt_exp_minutes: i64,
    email: &str,
    password_plain: &str,
) -> AppResult<LoginOutcome> {
    let user = admin_user_repo::find_by_email(db, email)
        .await?
        .ok_or_else(|| {
            AppError::unauthorized("INVALID_CREDENTIALS", "Credenciales inválidas")
        })?;

    let ok = password::verify_password(password_plain, &user.password_hash)?;
    if !ok {
        return Err(AppError::unauthorized(
            "INVALID_CREDENTIALS",
            "Credenciales inválidas",
        ));
    }

    let (token, expires_at) =
        jwt::issue(jwt_secret, jwt_exp_minutes, user.id, &user.email)?;
    admin_user_repo::touch_last_login(db, user.id).await?;

    Ok(LoginOutcome {
        user: user.into(),
        token,
        expires_at,
    })
}

pub async fn current_user(db: &PgPool, id: Uuid) -> AppResult<AdminUserPublic> {
    let user = admin_user_repo::find_by_id(db, id)
        .await?
        .ok_or_else(|| {
            AppError::unauthorized("USER_NOT_FOUND", "Usuario no encontrado")
        })?;
    Ok(user.into())
}