use axum::{extract::State, routing::get, Json, Router};
use serde_json::json;

use crate::error::AppResult;
use crate::state::AppState;

pub mod auth;
pub mod catalogs;
pub mod documents;
pub mod loans;
pub mod intake;
pub mod committees;
pub mod document_versions;
pub mod attachment;
pub mod dashboard;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/health", get(health))
        .nest("/api/v1/auth", crate::routes::auth::router())
        .nest("/api/v1/documents", crate::routes::documents::router())
        .nest("/api/v1/catalogs", crate::routes::catalogs::router())
        .nest("/api/v1/loans", crate::routes::loans::router())
        .nest("/api/v1/intake", crate::routes::intake::router())
        .nest("/api/v1/committees",crate::routes::committees::router())
        .nest("/api/v1/catalogs/committee-kinds", crate::routes::committees::kinds_router())
        .nest("/api/v1/document-versions",crate::routes::document_versions::router())
        .nest("/api/v1/attachments", crate::routes::attachment::attachments_router())
        .nest("/api/v1/dashboard", crate::routes::dashboard::router())
}

async fn health(State(state): State<AppState>) -> AppResult<Json<serde_json::Value>> {
    sqlx::query("SELECT 1").execute(&state.db).await?;
    Ok(Json(json!({ "status": "ok" })))
}