use axum::{
    extract::{Path, State},
    http::StatusCode,
    routing::get,
    Json, Router,
};
use uuid::Uuid;

use crate::error::AppError;
use crate::middleware::auth::AdminUser;
use crate::schemas::document_version::{
    CreateDocumentVersionRequest, DocumentVersionResponse,
};
use crate::services::document_version_service::DocumentVersionService;
use crate::state::AppState;

/// Se mergea dentro de `documents::router()` para heredar el prefijo `/api/v1/documents`.
pub fn router() -> Router<AppState> {
    Router::new()
        .route("/{id}/versions", get(list).post(create))
        .route("/{id}/versions/{version_number}", get(get_one))
}

async fn list(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(document_id): Path<Uuid>,
) -> Result<Json<Vec<DocumentVersionResponse>>, AppError> {
    let rows = DocumentVersionService::list(&state.db, document_id).await?;
    Ok(Json(
        rows.into_iter().map(DocumentVersionResponse::from).collect(),
    ))
}

async fn get_one(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path((document_id, version_number)): Path<(Uuid, i32)>,
) -> Result<Json<DocumentVersionResponse>, AppError> {
    let v = DocumentVersionService::get(&state.db, document_id, version_number).await?;
    Ok(Json(DocumentVersionResponse::from(v)))
}

async fn create(
    State(state): State<AppState>,
    admin: AdminUser,
    Path(document_id): Path<Uuid>,
    Json(req): Json<CreateDocumentVersionRequest>,
) -> Result<(StatusCode, Json<DocumentVersionResponse>), AppError> {
    let v = DocumentVersionService::create(&state.db, document_id, admin.id, req).await?;
    Ok((StatusCode::CREATED, Json(DocumentVersionResponse::from(v))))
}