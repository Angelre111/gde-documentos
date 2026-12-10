use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde_json::json;
use uuid::Uuid;
use validator::Validate;

use crate::error::{AppError, AppResult};
use crate::middleware::auth::AdminUser;
use crate::schemas::catalog::*;
use crate::services::catalog_service;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/document-types",
            get(list_document_types).post(create_document_type))
        .route("/document-types/{id}",
            axum::routing::patch(update_document_type).delete(delete_document_type))
        .route("/locations",
            get(list_locations).post(create_location))
        .route("/locations/{id}",
            axum::routing::patch(update_location).delete(delete_location))
        .route("/people",
            get(list_people).post(create_person))
        .route("/people/{id}",
            axum::routing::patch(update_person).delete(delete_person))
}

// ---------- DOCUMENT TYPES ----------

async fn list_document_types(
    State(state): State<AppState>,
    _u: AdminUser,
    Query(q): Query<ListQuery>,
) -> AppResult<impl IntoResponse> {
    let rows = catalog_service::list_document_types(&state.db, q.q, q.include_inactive).await?;
    Ok(Json(json!({ "data": rows })))
}

async fn create_document_type(
    State(state): State<AppState>,
    _u: AdminUser,
    Json(payload): Json<CreateDocumentTypeRequest>,
) -> AppResult<impl IntoResponse> {
    payload.validate().map_err(|e| AppError::bad_request("VALIDATION_ERROR", e.to_string()))?;
    let row = catalog_service::create_document_type(&state.db, payload).await?;
    Ok((StatusCode::CREATED, Json(json!({ "data": row }))))
}

async fn update_document_type(
    State(state): State<AppState>,
    _u: AdminUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateDocumentTypeRequest>,
) -> AppResult<impl IntoResponse> {
    let row = catalog_service::update_document_type(&state.db, id, payload).await?;
    Ok(Json(json!({ "data": row })))
}

async fn delete_document_type(
    State(state): State<AppState>,
    _u: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    catalog_service::delete_document_type(&state.db, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- LOCATIONS ----------

async fn list_locations(
    State(state): State<AppState>,
    _u: AdminUser,
    Query(q): Query<ListQuery>,
) -> AppResult<impl IntoResponse> {
    let rows = catalog_service::list_locations(&state.db, q.q, q.include_inactive).await?;
    Ok(Json(json!({ "data": rows })))
}

async fn create_location(
    State(state): State<AppState>,
    _u: AdminUser,
    Json(payload): Json<CreateLocationRequest>,
) -> AppResult<impl IntoResponse> {
    payload.validate().map_err(|e| AppError::bad_request("VALIDATION_ERROR", e.to_string()))?;
    let row = catalog_service::create_location(&state.db, payload).await?;
    Ok((StatusCode::CREATED, Json(json!({ "data": row }))))
}

async fn update_location(
    State(state): State<AppState>,
    _u: AdminUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateLocationRequest>,
) -> AppResult<impl IntoResponse> {
    let row = catalog_service::update_location(&state.db, id, payload).await?;
    Ok(Json(json!({ "data": row })))
}

async fn delete_location(
    State(state): State<AppState>,
    _u: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    catalog_service::delete_location(&state.db, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- PEOPLE ----------

async fn list_people(
    State(state): State<AppState>,
    _u: AdminUser,
    Query(q): Query<ListQuery>,
) -> AppResult<impl IntoResponse> {
    let rows = catalog_service::list_people(&state.db, q.q, q.include_inactive).await?;
    Ok(Json(json!({ "data": rows })))
}

async fn create_person(
    State(state): State<AppState>,
    _u: AdminUser,
    Json(payload): Json<CreatePersonRequest>,
) -> AppResult<impl IntoResponse> {
    payload.validate().map_err(|e| AppError::bad_request("VALIDATION_ERROR", e.to_string()))?;
    let row = catalog_service::create_person(&state.db, payload).await?;
    Ok((StatusCode::CREATED, Json(json!({ "data": row }))))
}

async fn update_person(
    State(state): State<AppState>,
    _u: AdminUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdatePersonRequest>,
) -> AppResult<impl IntoResponse> {
    let row = catalog_service::update_person(&state.db, id, payload).await?;
    Ok(Json(json!({ "data": row })))
}

async fn delete_person(
    State(state): State<AppState>,
    _u: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    catalog_service::delete_person(&state.db, id).await?;
    Ok(StatusCode::NO_CONTENT)
}