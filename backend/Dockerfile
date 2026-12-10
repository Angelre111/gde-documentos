# syntax=docker/dockerfile:1

# ============================================================
# Stage 1 — Builder
# ============================================================
FROM rust:1.89-slim-bookworm AS builder

WORKDIR /app

# Limita el paralelismo de rustc: con ~8 GB de RAM el build por defecto (1 job
# por hilo) dispara el consumo y puede morir por OOM. Sube el valor si amplías RAM.
ENV CARGO_BUILD_JOBS=2

# Dependencias de sistema para compilar (sqlx, reqwest con rustls no necesitan OpenSSL,
# pero pkg-config y ca-certificates sí ayudan a que los build scripts no fallen)
RUN apt-get update && apt-get install -y --no-install-recommends \
    pkg-config \
    ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# 1) Copiar SOLO los manifiestos primero → capa de cache de dependencias
COPY Cargo.toml Cargo.lock ./

# 2) Crear un src dummy y compilar para cachear todas las dependencias.
#    Cualquier cambio futuro en src/ invalida esta capa pero NO las deps.
RUN mkdir src && echo 'fn main() {}' > src/main.rs \
 && cargo build --release --locked \
 && rm -rf src target/release/deps/gde_escolar_backend* target/release/gde-escolar-backend*

# 3) Copiar el código real + migraciones
COPY src ./src
COPY migrations ./migrations

# 4) Build final (solo recompila tu crate, no las deps)
RUN cargo build --release --locked --bin gde-escolar-backend

# ============================================================
# Stage 2 — Runtime
# ============================================================
FROM debian:bookworm-slim AS runtime

# Usuario no root
RUN groupadd --system --gid 1001 app \
 && useradd  --system --uid 1001 --gid app --create-home app

# Solo ca-certificates: reqwest va con rustls, sqlx va con rustls,
# no necesitamos libssl3 ni OpenSSL en runtime.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Binario + migraciones (main.rs las ejecuta con sqlx::migrate!)
COPY --from=builder --chown=app:app /app/target/release/gde-escolar-backend /usr/local/bin/gde-escolar-backend
COPY --from=builder --chown=app:app /app/migrations ./migrations

USER app

# Render inyecta PORT; dejamos 8080 como fallback (config.rs lo respeta)
ENV PORT=8080
EXPOSE 8080

CMD ["gde-escolar-backend"]
