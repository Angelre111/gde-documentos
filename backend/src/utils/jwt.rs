use chrono::{Duration, Utc};
use jsonwebtoken::{
    decode, encode, Algorithm, DecodingKey, EncodingKey, Header, Validation,
};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::error::{AppError, AppResult};

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub sub:   Uuid,
    pub email: String,
    pub iat:   i64,
    pub exp:   i64,
}

pub fn issue(
    secret: &str,
    exp_minutes: i64,
    user_id: Uuid,
    email: &str,
) -> AppResult<(String, i64)> {
    let now = Utc::now();
    let exp = now + Duration::minutes(exp_minutes);
    let claims = Claims {
        sub: user_id,
        email: email.to_string(),
        iat: now.timestamp(),
        exp: exp.timestamp(),
    };
    let token = encode(
        &Header::default(),
        &claims,
        &EncodingKey::from_secret(secret.as_bytes()),
    )
    .map_err(|e| AppError::Internal(anyhow::anyhow!("jwt encode falló: {e}")))?;
    Ok((token, exp.timestamp()))
}

pub fn verify(secret: &str, token: &str) -> AppResult<Claims> {
    let mut validation = Validation::new(Algorithm::HS256);
    validation.validate_exp = true;
    decode::<Claims>(
        token,
        &DecodingKey::from_secret(secret.as_bytes()),
        &validation,
    )
    .map(|d| d.claims)
    .map_err(|_| AppError::unauthorized("INVALID_TOKEN", "Token inválido o expirado"))
}