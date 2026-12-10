use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    routing::{delete, get, patch, post},
    Json, Router,
};
use uuid::Uuid;

use crate::error::AppError;
use crate::middleware::auth::AdminUser;
use crate::models::committee::CommitteeStatus;
use crate::repositories::committee_repo::CommitteeRepository;
use crate::schemas::committee::{
    AddMemberRequest, CommitteeKindListQuery, CommitteeKindResponse, CommitteeListQuery,
    CommitteeMemberResponse, CommitteeResponse, CreateCommitteeKindRequest, CreateCommitteeRequest,
    UpdateCommitteeKindRequest, UpdateCommitteeRequest,
};
use crate::services::committee_service::CommitteeService;
use crate::state::AppState;

// ============ /api/v1/committees ============

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}", get(get_one).patch(update).delete(soft_delete))
        .route("/{id}/activate", post(activate))
        .route("/{id}/deactivate", post(deactivate))
        .route("/{id}/members", get(list_members).post(add_member))
        .route("/{id}/members/{person_id}", delete(remove_member))
}

async fn create(
    State(state): State<AppState>,
    _admin: AdminUser,
    Json(req): Json<CreateCommitteeRequest>,
) -> Result<(StatusCode, Json<CommitteeResponse>), AppError> {
    let c = CommitteeService::create(&state.db, req).await?;
    Ok((StatusCode::CREATED, Json(build_response(c))))
}

async fn list(
    State(state): State<AppState>,
    _admin: AdminUser,
    Query(q): Query<CommitteeListQuery>,
) -> Result<Json<Vec<CommitteeResponse>>, AppError> {
    let rows = CommitteeRepository::list(&state.db, &q).await?;
    Ok(Json(rows.into_iter().map(build_response).collect()))
}

async fn get_one(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<Json<CommitteeResponse>, AppError> {
    let c = CommitteeRepository::find_by_id(&state.db, id)
        .await?
        .ok_or_else(|| AppError::not_found("COMMITTEE_NOT_FOUND", "Comité no encontrado"))?;
    Ok(Json(build_response(c)))
}

async fn update(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateCommitteeRequest>,
) -> Result<Json<CommitteeResponse>, AppError> {
    let c = CommitteeService::update(&state.db, id, req).await?;
    Ok(Json(build_response(c)))
}

async fn soft_delete(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    CommitteeService::soft_delete(&state.db, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

async fn activate(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<Json<CommitteeResponse>, AppError> {
    let c = CommitteeService::set_status(&state.db, id, CommitteeStatus::Active).await?;
    Ok(Json(build_response(c)))
}

async fn deactivate(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<Json<CommitteeResponse>, AppError> {
    let c = CommitteeService::set_status(&state.db, id, CommitteeStatus::Inactive).await?;
    Ok(Json(build_response(c)))
}

async fn list_members(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<Json<Vec<CommitteeMemberResponse>>, AppError> {
    let rows = CommitteeService::list_members(&state.db, id).await?;
    Ok(Json(rows.into_iter().map(member_response).collect()))
}

async fn add_member(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<AddMemberRequest>,
) -> Result<(StatusCode, Json<Vec<CommitteeMemberResponse>>), AppError> {
    let rows = CommitteeService::add_member(&state.db, id, req).await?;
    Ok((
        StatusCode::CREATED,
        Json(rows.into_iter().map(member_response).collect()),
    ))
}

async fn remove_member(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path((id, person_id)): Path<(Uuid, Uuid)>,
) -> Result<StatusCode, AppError> {
    CommitteeService::remove_member(&state.db, id, person_id).await?;
    Ok(StatusCode::NO_CONTENT)
}

// ============ /api/v1/catalogs/committee-kinds ============

pub fn kinds_router() -> Router<AppState> {
    Router::new()
        .route("/", get(list_kinds).post(create_kind))
        .route("/{id}", patch(update_kind).delete(delete_kind))
}

async fn list_kinds(
    State(state): State<AppState>,
    _admin: AdminUser,
    Query(q): Query<CommitteeKindListQuery>,
) -> Result<Json<Vec<CommitteeKindResponse>>, AppError> {
    let rows = CommitteeService::list_kinds(&state.db, &q).await?;
    Ok(Json(rows.into_iter().map(CommitteeKindResponse::from).collect()))
}

async fn create_kind(
    State(state): State<AppState>,
    _admin: AdminUser,
    Json(req): Json<CreateCommitteeKindRequest>,
) -> Result<(StatusCode, Json<CommitteeKindResponse>), AppError> {
    let k = CommitteeService::create_kind(&state.db, req).await?;
    Ok((StatusCode::CREATED, Json(CommitteeKindResponse::from(k))))
}

async fn update_kind(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<UpdateCommitteeKindRequest>,
) -> Result<Json<CommitteeKindResponse>, AppError> {
    let k = CommitteeService::update_kind(&state.db, id, req).await?;
    Ok(Json(CommitteeKindResponse::from(k)))
}

async fn delete_kind(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, AppError> {
    CommitteeService::delete_kind(&state.db, id).await?;
    Ok(StatusCode::NO_CONTENT)
}

// ============ helpers ============

fn member_response(m: crate::repositories::committee_repo::CommitteeMemberWithPerson) -> CommitteeMemberResponse {
    CommitteeMemberResponse {
        committee_id: m.committee_id,
        person_id: m.person_id,
        person_name: m.person_name,
        role: m.role,
        joined_at: m.joined_at,
    }
}

fn build_response(
    c: crate::repositories::committee_repo::CommitteeWithRelations,
) -> CommitteeResponse {
    CommitteeResponse {
        id: c.id,
        kind_id: c.kind_id,
        kind_name: c.kind_name,
        name: c.name,
        period: c.period,
        coordinator_id: c.coordinator_id,
        coordinator_name: c.coordinator_name,
        status: c.status,
        start_date: c.start_date,
        end_date: c.end_date,
        notes: c.notes,
        member_count: c.member_count,
        deleted_at: c.deleted_at,
        created_at: c.created_at,
        updated_at: c.updated_at,
    }
}