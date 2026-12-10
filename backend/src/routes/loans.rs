use axum::{
    extract::{Path, Query, State},
    routing::{get, post},
    Json, Router,
};
use uuid::Uuid;

use crate::error::AppError;
use crate::middleware::auth::AdminUser;
use crate::repositories::loan_repo::LoanRepository;
use crate::schemas::loan::{
    CancelLoanRequest, CreateLoanRequest, LoanListQuery, LoanResponse, ReturnLoanRequest,
};
use crate::services::loan_service::LoanService;
use crate::state::AppState;

pub fn router() -> Router<AppState> {
    Router::new()
        .route("/", get(list).post(create))
        .route("/{id}/return", post(return_loan))
        .route("/{id}/cancel", post(cancel))
}

async fn create(
    State(state): State<AppState>,
    admin: AdminUser,
    Json(req): Json<CreateLoanRequest>,
) -> Result<Json<LoanResponse>, AppError> {
    let loan = LoanService::create(&state.db, admin.id, req).await?;
    Ok(Json(LoanResponse::from(loan)))
}

async fn list(
    State(state): State<AppState>,
    _admin: AdminUser,
    Query(q): Query<LoanListQuery>,
) -> Result<Json<Vec<LoanResponse>>, AppError> {
    let rows = LoanRepository::list(&state.db, &q).await?;
    Ok(Json(rows.into_iter().map(LoanResponse::from).collect()))
}

async fn return_loan(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<ReturnLoanRequest>,
) -> Result<Json<LoanResponse>, AppError> {
    let loan = LoanService::return_loan(&state.db, id, req).await?;
    Ok(Json(LoanResponse::from(loan)))
}

async fn cancel(
    State(state): State<AppState>,
    _admin: AdminUser,
    Path(id): Path<Uuid>,
    Json(req): Json<CancelLoanRequest>,
) -> Result<Json<LoanResponse>, AppError> {
    let loan = LoanService::cancel(&state.db, id, req).await?;
    Ok(Json(LoanResponse::from(loan)))
}