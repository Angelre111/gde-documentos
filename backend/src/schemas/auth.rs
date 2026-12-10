use serde::Deserialize;
use validator::Validate;

#[derive(Debug, Deserialize, Validate)]
pub struct LoginRequest {
    #[validate(email(message = "email inválido"))]
    pub email: String,
    #[validate(length(min = 1, message = "password requerido"))]
    pub password: String,
}