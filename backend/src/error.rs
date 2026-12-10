use axum::{
    http::StatusCode,
    response::{IntoResponse, Response},
    Json,
};
use serde_json::json;
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("bad request [{code}]: {message}")]
    BadRequest { code: &'static str, message: String },

    #[error("unauthorized [{code}]: {message}")]
    Unauthorized { code: &'static str, message: String },

    #[error("forbidden [{code}]: {message}")]
    Forbidden { code: &'static str, message: String },

    #[error("not found [{code}]: {message}")]
    NotFound { code: &'static str, message: String },

    #[error("conflict [{code}]: {message}")]
    Conflict { code: &'static str, message: String },

    #[error("unprocessable [{code}]: {message}")]
    Unprocessable { code: &'static str, message: String },

    #[error(transparent)]
    Database(#[from] sqlx::Error),

    #[error(transparent)]
    Internal(#[from] anyhow::Error),
}

impl AppError {
    pub fn bad_request(code: &'static str, message: impl Into<String>) -> Self {
        Self::BadRequest { code, message: message.into() }
    }
    pub fn unauthorized(code: &'static str, message: impl Into<String>) -> Self {
        Self::Unauthorized { code, message: message.into() }
    }
    pub fn forbidden(code: &'static str, message: impl Into<String>) -> Self {
        Self::Forbidden { code, message: message.into() }
    }
    pub fn not_found(code: &'static str, message: impl Into<String>) -> Self {
        Self::NotFound { code, message: message.into() }
    }
    pub fn conflict(code: &'static str, message: impl Into<String>) -> Self {
        Self::Conflict { code, message: message.into() }
    }
    pub fn unprocessable(code: &'static str, message: impl Into<String>) -> Self {
        Self::Unprocessable { code, message: message.into() }
    }
}

impl IntoResponse for AppError {
    fn into_response(self) -> Response {
        let (status, code, message) = match self {
            Self::BadRequest { code, message }        => (StatusCode::BAD_REQUEST, code, message),
            Self::Unauthorized { code, message }      => (StatusCode::UNAUTHORIZED, code, message),
            Self::Forbidden { code, message }         => (StatusCode::FORBIDDEN, code, message),
            Self::NotFound { code, message }          => (StatusCode::NOT_FOUND, code, message),
            Self::Conflict { code, message }          => (StatusCode::CONFLICT, code, message),
            Self::Unprocessable { code, message }     => (StatusCode::UNPROCESSABLE_ENTITY, code, message),

            Self::Database(err) => {
                // Detectar errores de Postgres reconocibles y mapearlos a HTTP sensato.
                let mapped = err
                    .as_database_error()
                    .map(|db| {
                        if db.is_unique_violation() {
                            Some((
                                StatusCode::CONFLICT,
                                "DUPLICATE",
                                "Ya existe un registro con esos datos".to_string(),
                            ))
                        } else if db.is_foreign_key_violation() {
                            Some((
                                StatusCode::CONFLICT,
                                "FK_VIOLATION",
                                "Operación rechazada por integridad referencial".to_string(),
                            ))
                        } else if db.is_check_violation() {
                            Some((
                                StatusCode::UNPROCESSABLE_ENTITY,
                                "CHECK_VIOLATION",
                                "Los datos no cumplen una regla de negocio".to_string(),
                            ))
                        } else if db.code().as_deref() == Some("P0001") {
                            Some((
                                StatusCode::UNPROCESSABLE_ENTITY,
                                "DOMAIN_RULE",
                                db.message().to_string(),
                            ))
                        } else {
                            None
                        }
                    })
                    .flatten();

                if let Some(m) = mapped {
                    tracing::warn!(error = %err, "db error mapeado a respuesta controlada");
                    m
                } else if matches!(err, sqlx::Error::RowNotFound) {
                    (StatusCode::NOT_FOUND, "NOT_FOUND", "Recurso no encontrado".to_string())
                } else {
                    tracing::error!(error = %err, "error de base de datos no controlado");
                    (
                        StatusCode::INTERNAL_SERVER_ERROR,
                        "DB_ERROR",
                        "Error de base de datos".to_string(),
                    )
                }
            }

            Self::Internal(err) => {
                tracing::error!(error = ?err, "error interno");
                (
                    StatusCode::INTERNAL_SERVER_ERROR,
                    "INTERNAL",
                    "Error interno del servidor".to_string(),
                )
            }
        };

        let body = Json(json!({ "error": { "code": code, "message": message } }));
        (status, body).into_response()
    }
}

pub type AppResult<T> = Result<T, AppError>;