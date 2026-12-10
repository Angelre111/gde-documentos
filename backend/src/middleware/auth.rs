use axum::{extract::FromRequestParts, http::request::Parts};
use axum_extra::extract::cookie::CookieJar;
use uuid::Uuid;

use crate::error::AppError;
use crate::state::AppState;
use crate::utils::jwt;

pub struct AdminUser {
    pub id:    Uuid,
    pub email: String,
}

impl FromRequestParts<AppState> for AdminUser {
    type Rejection = AppError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let jar = CookieJar::from_headers(&parts.headers);
        let cookie_name = &state.cfg.cookie_name;
        let token = jar
            .get(cookie_name)
            .map(|c| c.value().to_string())
            .ok_or_else(|| {
                AppError::unauthorized("NOT_AUTHENTICATED", "Sesión no iniciada")
            })?;

        let claims = jwt::verify(&state.cfg.jwt_secret, &token)?;

        Ok(AdminUser {
            id:    claims.sub,
            email: claims.email,
        })
    }
}