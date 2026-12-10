use axum::{extract::State, routing::get, Json, Router};

use crate::error::AppError;
use crate::middleware::auth::AdminUser;
use crate::schemas::dashboard::DashboardSummaryResponse;
use crate::services::dashboard_service::DashboardService;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new().route("/summary", get(summary))
}

async fn summary(
    State(state): State<AppState>,
    _admin: AdminUser,
) -> Result<Json<DashboardSummaryResponse>, AppError> {
    let data = DashboardService::summary(&state.db).await?;
    Ok(Json(DashboardSummaryResponse { data }))
}