use axum::{
    extract::State,
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use axum_extra::extract::cookie::{Cookie, CookieJar, SameSite};
use serde_json::json;
use time::Duration as TimeDuration;
use validator::Validate;

use crate::error::{AppError, AppResult};
use crate::middleware::auth::AdminUser;
use crate::schemas::auth::LoginRequest;
use crate::services::auth_service;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/login", post(login))
        .route("/logout", post(logout))
        .route("/me", get(me))
}

async fn login(
    State(state): State<AppState>,
    jar: CookieJar,
    Json(payload): Json<LoginRequest>,
) -> AppResult<impl IntoResponse> {
    payload
        .validate()
        .map_err(|e| AppError::bad_request("VALIDATION_ERROR", e.to_string()))?;

    let outcome = auth_service::login(
        &state.db,
        &state.cfg.jwt_secret,
        state.cfg.jwt_exp_minutes,
        &payload.email,
        &payload.password,
    )
    .await?;

    let mut cookie = Cookie::new(state.cfg.cookie_name.clone(), outcome.token);
    cookie.set_http_only(true);
    cookie.set_secure(state.cfg.cookie_secure);
    cookie.set_same_site(SameSite::Lax);
    cookie.set_path("/");
    cookie.set_max_age(TimeDuration::minutes(state.cfg.jwt_exp_minutes));
    if let Some(domain) = &state.cfg.cookie_domain {
        cookie.set_domain(domain.clone());
    }

    let jar = jar.add(cookie);
    Ok((
        jar,
        Json(json!({
            "data": {
                "user":       outcome.user,
                "expires_at": outcome.expires_at,
            }
        })),
    ))
}

async fn logout(State(state): State<AppState>, jar: CookieJar) -> impl IntoResponse {
    let jar = jar.remove(Cookie::from(state.cfg.cookie_name.clone()));
    (jar, StatusCode::NO_CONTENT)
}

async fn me(State(state): State<AppState>, user: AdminUser) -> AppResult<impl IntoResponse> {
    let u = auth_service::current_user(&state.db, user.id).await?;
    Ok(Json(json!({ "data": u })))
}