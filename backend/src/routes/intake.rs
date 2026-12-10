use axum::{
    extract::{Path, Query, State},
    routing::{get, patch, post},
    Json, Router,
};
use uuid::Uuid;

use crate::error::AppError;
use crate::middleware::auth::AdminUser;
use crate::repositories::intake_repo::IntakeRepository;
use crate::schemas::intake::{
    CloseIntakeItemRequest, CreateIntakeItemRequest, DiscardIntakeItemRequest,
    IntakeItemResponse, IntakeListQuery, UpdateIntakeItemRequest,
};
use crate::services::intake_service::IntakeService;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}", patch(update))
        .route("/{id}/close", post(close))
        .route("/{id}/discard", post(discard))
}

async fn create(
    State(state): State<AppState>,
    _admin: AdminUser,
    Json(req): Json<CreateIntakeItemRequest>,
) -> Result<Json<IntakeItemResponse>, AppError> {
    let item = IntakeService::create(&state.db, req).await?;
    Ok(Json(IntakeItemResponse::from(item)))
}

async fn list(
    State(state): State<AppState>,
    _admin: AdminUser,
    Query(q): Query<IntakeListQuery>,
) -> Result<Json<Vec<IntakeItemResponse>>, AppError> {
    let rows = IntakeRepository::list(&state.db, &q).await?;
    Ok(Json(rows.into_iter().map(IntakeItemResponse::from).collect()))
}

async fn update(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateIntakeItemRequest>,
) -> Result<Json<IntakeItemResponse>, AppError> {
    let item = IntakeService::update(&state.db, id, req).await?;
    Ok(Json(IntakeItemResponse::from(item)))
}

async fn close(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<CloseIntakeItemRequest>,
) -> Result<Json<IntakeItemResponse>, AppError> {
    let item = IntakeService::close(&state.db, id, req).await?;
    Ok(Json(IntakeItemResponse::from(item)))
}

async fn discard(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<DiscardIntakeItemRequest>,
) -> Result<Json<IntakeItemResponse>, AppError> {
    let item = IntakeService::discard(&state.db, id, req).await?;
    Ok(Json(IntakeItemResponse::from(item)))
}