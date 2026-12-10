use axum::{
    body::Body,
    extract::{DefaultBodyLimit, Multipart, Path, State},
    http::{header, HeaderValue, StatusCode},
    response::{IntoResponse, Response},
    routing::{delete, get},
    Json, Router,
};
use uuid::Uuid;

use crate::error::AppError;
use crate::middleware::auth::AdminUser;
use crate::schemas::attachment::AttachmentResponse;
use crate::services::attachment_service::{AttachmentService, MAX_SIZE_BYTES};
use crate::state::AppState;

/// Rutas /documents/{id}/attachments — se mergea dentro de documents::router().
pub fn document_attachments_router() -> Router<AppState> {
    Router::new()
        .route("/{id}/attachments", get(list).post(upload))
        .layer(DefaultBodyLimit::max(MAX_SIZE_BYTES + 2 * 1024 * 1024))
}

/// Rutas /attachments/{id} — se nest en /api/v1/attachments.
pub fn attachments_router() -> Router<AppState> {
    Router::new()
        .route("/{id}/download", get(download))
        .route("/{id}", delete(remove))
}

async fn list(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(document_id): Path<Uuid>,
) -> Result<Json<Vec<AttachmentResponse>>, AppError> {
    let rows = AttachmentService::list(&state.db, document_id).await?;
    Ok(Json(rows.into_iter().map(AttachmentResponse::from).collect()))
}

async fn upload(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(document_id): Path<Uuid>,
    mut multipart: Multipart,
) -> Result<(StatusCode, Json<AttachmentResponse>), AppError> {
    let mut file_bytes: Option<Vec<u8>> = None;
    let mut file_name: Option<String> = None;
    let mut mime_type: Option<String> = None;

    while let Some(field) = multipart
        .next_field()
        .await
        .map_err(|e| AppError::unprocessable("MULTIPART_ERROR", e.to_string()))?
    {
        if field.name() != Some("file") {
            continue;
        }
        file_name = field.file_name().map(String::from);
        mime_type = field.content_type().map(String::from);
        let bytes = field
            .bytes()
            .await
            .map_err(|e| AppError::unprocessable("MULTIPART_ERROR", e.to_string()))?;
        file_bytes = Some(bytes.to_vec());
    }

    let bytes = file_bytes
        .ok_or_else(|| AppError::unprocessable("FILE_REQUIRED", "Falta el campo 'file'"))?;
    let name = file_name
        .ok_or_else(|| AppError::unprocessable("FILE_NAME_REQUIRED", "Falta file_name"))?;
    let mime = mime_type
        .ok_or_else(|| AppError::unprocessable("MIME_REQUIRED", "Falta Content-Type"))?;

    let a = AttachmentService::upload(&state.db, &state.cfg, document_id, name, mime, bytes).await?;
    Ok((StatusCode::CREATED, Json(AttachmentResponse::from(a))))
}

async fn download(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<Response, AppError> {
    let (a, bytes) = AttachmentService::download(&state.db, &state.cfg, id).await?;

    let disposition = format!("attachment; filename=\"{}\"", a.file_name.replace('"', ""));
    let ct = HeaderValue::from_str(&a.mime_type)
        .unwrap_or(HeaderValue::from_static("application/octet-stream"));
    let cd = HeaderValue::from_str(&disposition).unwrap_or(HeaderValue::from_static("attachment"));

    let mut resp = Response::new(Body::from(bytes)).into_response();
    resp.headers_mut().insert(header::CONTENT_TYPE, ct);
    resp.headers_mut().insert(header::CONTENT_DISPOSITION, cd);
    Ok(resp)
}

async fn remove(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    AttachmentService::delete(&state.db, &state.cfg, id).await?;
    Ok(StatusCode::NO_CONTENT)
}