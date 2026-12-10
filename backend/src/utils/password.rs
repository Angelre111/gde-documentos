use bcrypt::{hash, verify, DEFAULT_COST};

use crate::error::{AppError, AppResult};

pub fn hash_password(plain: &str) -> AppResult<String> {
    hash(plain, DEFAULT_COST)
        .map_err(|e| AppError::Internal(anyhow::anyhow!("bcrypt hash falló: {e}")))
}

pub fn verify_password(plain: &str, hashed: &str) -> AppResult<bool> {
    verify(plain, hashed)
        .map_err(|e| AppError::Internal(anyhow::anyhow!("bcrypt verify falló: {e}")))
}