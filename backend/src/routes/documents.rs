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
use crate::schemas::document::{
    ArchiveRequest, CreateDocumentRequest, DocumentListQuery, DocumentListResponse,
    DocumentResponse, PaginationMeta, ReactivateRequest, UpdateDocumentRequest,
};
use crate::services::document_service;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_documents).post(create_document))
        .route(
            "/{id}",
            get(get_document).patch(update_document).delete(delete_document),
        )
        .route("/{id}/archive", post(archive_document))
        .route("/{id}/missing", post(mark_missing))
        .route("/{id}/retire", post(retire_document))
        .route("/{id}/reactivate", post(reactivate_document))  
        .merge(crate::routes::document_versions::router())
        .merge(crate::routes::attachment::document_attachments_router())
}

async fn list_documents(
    State(state): State<AppState>,
    _user: AdminUser,
    Query(query): Query<DocumentListQuery>,
) -> AppResult<impl IntoResponse> {
    let filter = query.into_filter();
    let page = filter.page;
    let per_page = filter.per_page;
    let (rows, total) = document_service::list(&state.db, filter).await?;
    let data: Vec<DocumentResponse> = rows
        .into_iter()
        .map(|(d, l)| DocumentResponse::from_row(d, l))
        .collect();
    Ok(Json(DocumentListResponse {
        data,
        meta: PaginationMeta { page, per_page, total },
    }))
}

async fn create_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Json(payload): Json<CreateDocumentRequest>,
) -> AppResult<impl IntoResponse> {
    payload
        .validate()
        .map_err(|e| AppError::bad_request("VALIDATION_ERROR", e.to_string()))?;
    let doc = document_service::create(&state.db, payload).await?;
    let loan = document_service::get(&state.db, doc.id).await?.1;
    Ok((
        StatusCode::CREATED,
        Json(json!({ "data": DocumentResponse::from_row(doc, loan) })),
    ))
}

async fn get_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let (doc, loan) = document_service::get(&state.db, id).await?;
    Ok(Json(json!({ "data": DocumentResponse::from_row(doc, loan) })))
}

async fn update_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateDocumentRequest>,
) -> AppResult<impl IntoResponse> {
    payload
        .validate()
        .map_err(|e| AppError::bad_request("VALIDATION_ERROR", e.to_string()))?;
    let doc = document_service::update(&state.db, id, payload).await?;
    let loan = document_service::get(&state.db, doc.id).await?.1;
    Ok(Json(json!({ "data": DocumentResponse::from_row(doc, loan) })))
}

async fn delete_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    document_service::soft_delete(&state.db, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn archive_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<ArchiveRequest>,
) -> AppResult<impl IntoResponse> {
    let doc = document_service::archive(&state.db, id, payload).await?;
    Ok(Json(json!({ "data": DocumentResponse::from_row(doc, None) })))
}

async fn mark_missing(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let doc = document_service::mark_missing(&state.db, id).await?;
    Ok(Json(json!({ "data": DocumentResponse::from_row(doc, None) })))
}

async fn retire_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
) -> AppResult<impl IntoResponse> {
    let doc = document_service::retire(&state.db, id).await?;
    Ok(Json(json!({ "data": DocumentResponse::from_row(doc, None) })))
}

async fn reactivate_document(
    State(state): State<AppState>,
    _user: AdminUser,
    Path(id): Path<Uuid>,
    Json(payload): Json<ReactivateRequest>,
) -> AppResult<impl IntoResponse> {
    let doc = document_service::reactivate(&state.db, id, payload).await?;
    Ok(Json(json!({ "data": DocumentResponse::from_row(doc, None) })))
}