use std::{net::SocketAddr, str::FromStr, sync::Arc, time::Duration};

use anyhow::Context;
use axum::http::{
    header::{AUTHORIZATION, CONTENT_TYPE, COOKIE},
    HeaderValue, Method,
};
use tower_http::cors::{AllowOrigin, CorsLayer};
use tower_http::trace::TraceLayer;
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt, EnvFilter};

mod config;
mod error;
mod middleware;
mod models;
mod repositories;
mod routes;
mod schemas;
mod services;
mod state;
mod utils;

use config::Config;
use state::AppState;

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    init_tracing();

    dotenvy::dotenv().ok();
    let cfg = Arc::new(Config::from_env().context("config inválida")?);
    tracing::info!(env = %cfg.environment, port = cfg.port, "config cargada");

    // Pool con statement cache deshabilitado (compatibilidad con PgBouncer/Supabase)
    let connect_opts = sqlx::postgres::PgConnectOptions::from_str(&cfg.database_url)
        .context("DATABASE_URL inválida")?
        .statement_cache_capacity(0);

    let pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(8)
        .min_connections(1)
        .acquire_timeout(Duration::from_secs(10))
        .idle_timeout(Duration::from_secs(300))
        .connect_with(connect_opts)
        .await
        .context("no se pudo conectar a Postgres")?;
    tracing::info!("conectado a Postgres");

    sqlx::migrate!("./migrations")
        .run(&pool)
        .await
        .context("fallo al aplicar migraciones")?;
    tracing::info!("migraciones aplicadas");

    let state = AppState { db: pool, cfg: cfg.clone() };

    let cors = build_cors(&cfg)?;

    let app = routes::router()
        .layer(TraceLayer::new_for_http())
        .layer(cors)
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], cfg.port));
    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .with_context(|| format!("no se pudo enlazar {addr}"))?;
    tracing::info!("escuchando en http://{addr}");

    axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
        .context("fallo el servidor HTTP")?;

    tracing::info!("apagado limpio");
    Ok(())
}

fn init_tracing() {
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| "info,sqlx=warn,tower_http=info".into());
    tracing_subscriber::registry()
        .with(filter)
        .with(tracing_subscriber::fmt::layer().with_target(true))
        .init();
}

fn build_cors(cfg: &Config) -> anyhow::Result<CorsLayer> {
    let origin = HeaderValue::from_str(&cfg.allowed_origin)
        .with_context(|| format!("ALLOWED_ORIGIN inválido: {}", cfg.allowed_origin))?;

    Ok(CorsLayer::new()
        .allow_origin(AllowOrigin::exact(origin))
        .allow_credentials(true)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PATCH,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([AUTHORIZATION, CONTENT_TYPE, COOKIE])
        .max_age(Duration::from_secs(3600)))
}

async fn shutdown_signal() {
    let ctrl_c = async {
        tokio::signal::ctrl_c().await.expect("fallo al instalar Ctrl+C");
    };

    #[cfg(unix)]
    let terminate = async {
        tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
            .expect("fallo al instalar SIGTERM")
            .recv()
            .await;
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c    => {},
        _ = terminate => {},
    }
    tracing::info!("señal de apagado recibida");
}