use std::{env, str::FromStr};

use anyhow::{Context, Result};
use sqlx::postgres::{PgConnectOptions, PgPoolOptions};
use uuid::Uuid;

#[tokio::main]
async fn main() -> Result<()> {
    dotenvy::dotenv().ok();

    let db_url   = env::var("DATABASE_URL").context("DATABASE_URL faltante")?;
    let email    = env::var("SEED_ADMIN_EMAIL").context("SEED_ADMIN_EMAIL faltante")?;
    let password = env::var("SEED_ADMIN_PASSWORD").context("SEED_ADMIN_PASSWORD faltante")?;

    if password.len() < 8 {
        anyhow::bail!("password debe tener al menos 8 caracteres");
    }

    let hash = bcrypt::hash(&password, bcrypt::DEFAULT_COST).context("fallo bcrypt")?;

    let connect_opts = PgConnectOptions::from_str(&db_url)
        .context("DATABASE_URL inválida")?
        .statement_cache_capacity(0);

    let pool = PgPoolOptions::new()
        .max_connections(1)
        .connect_with(connect_opts)
        .await
        .context("no se pudo conectar a Postgres")?;

    let existing: Option<Uuid> =
        sqlx::query_scalar("SELECT id FROM admin_users WHERE email = $1")
            .bind(&email)
            .fetch_optional(&pool)
            .await?;

    if let Some(id) = existing {
        sqlx::query("UPDATE admin_users SET password_hash = $1 WHERE id = $2")
            .bind(&hash)
            .bind(id)
            .execute(&pool)
            .await?;
        println!("admin actualizado: {email} ({id})");
    } else {
        let id: Uuid = sqlx::query_scalar(
            "INSERT INTO admin_users (email, password_hash) VALUES ($1, $2) RETURNING id",
        )
        .bind(&email)
        .bind(&hash)
        .fetch_one(&pool)
        .await?;
        println!("admin creado: {email} ({id})");
    }

    Ok(())
}