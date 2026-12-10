use std::env;

use anyhow::{Context, Result};

#[derive(Debug, Clone)]
pub struct Config {
    pub database_url:        String,
    pub jwt_secret:          String,
    pub jwt_exp_minutes:     i64,
    pub allowed_origin:      String,
    pub port:                u16,
    pub environment:         String,
    pub cookie_name:         String,
    pub cookie_secure:       bool,
    pub cookie_domain:       Option<String>,
    pub supabase_url:        String,
    pub supabase_secret_key: String,
    pub attachments_bucket:  String,
}

impl Config {
    pub fn from_env() -> Result<Self> {
        let database_url = env::var("DATABASE_URL")
            .context("Falta DATABASE_URL en el entorno")?;

        let jwt_secret = env::var("JWT_SECRET")
            .context("Falta JWT_SECRET en el entorno")?;
        if jwt_secret.len() < 32 {
            anyhow::bail!("JWT_SECRET debe tener al menos 32 caracteres");
        }

        let jwt_exp_minutes = env::var("JWT_EXP_MINUTES")
            .ok()
            .and_then(|v| v.parse::<i64>().ok())
            .filter(|v| *v > 0)
            .unwrap_or(720);

        let allowed_origin = env::var("ALLOWED_ORIGIN")
            .unwrap_or_else(|_| "http://localhost:3000".to_string());

        let port = env::var("PORT")
            .ok()
            .and_then(|v| v.parse::<u16>().ok())
            .unwrap_or(8080);

        let environment = env::var("APP_ENV").unwrap_or_else(|_| "development".to_string());
        let is_prod = environment == "production";

        let cookie_name = env::var("COOKIE_NAME").unwrap_or_else(|_| "gde_session".to_string());

        let cookie_secure = env::var("COOKIE_SECURE")
            .ok()
            .map(|v| matches!(v.to_ascii_lowercase().as_str(), "1" | "true" | "yes"))
            .unwrap_or(is_prod);

        let cookie_domain = env::var("COOKIE_DOMAIN")
            .ok()
            .filter(|s| !s.trim().is_empty());

        let supabase_url = env::var("SUPABASE_URL")
            .map_err(|_| anyhow::anyhow!("SUPABASE_URL requerido"))?;
        let supabase_secret_key = env::var("SUPABASE_SECRET_KEY")
            .map_err(|_| anyhow::anyhow!("SUPABASE_SECRET_KEY requerido"))?;
        let attachments_bucket = env::var("SUPABASE_ATTACHMENTS_BUCKET")
            .unwrap_or_else(|_| "attachments".to_string());

        Ok(Self {
            database_url,
            jwt_secret,
            jwt_exp_minutes,
            allowed_origin,
            port,
            environment,
            cookie_name,
            cookie_secure,
            cookie_domain,
            supabase_url,
            supabase_secret_key,
            attachments_bucket,
        })
    }
}