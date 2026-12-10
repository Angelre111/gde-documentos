use chrono::{Datelike, Utc};
use sqlx::{PgPool, Postgres, QueryBuilder};
use uuid::Uuid;

use crate::error::{AppError, AppResult};
use crate::models::document::{Document, DocumentStatus, DocumentWithTotal};
use crate::schemas::document::{DocumentFilter, UpdateDocumentRequest};

const COLS: &str = "id, code, title, document_type_id, committee_id, period, \
                    document_date, author_person_id, responsible_person_id, location_id, \
                    confidentiality, status, current_version, body_md, notes, \
                    deleted_at, created_at, updated_at";

pub async fn find_by_id(db: &PgPool, id: Uuid) -> AppResult<Option<Document>> {
    let sql = format!("SELECT {COLS} FROM documents WHERE id = $1 AND deleted_at IS NULL");
    Ok(sqlx::query_as::<_, Document>(&sql).bind(id).fetch_optional(db).await?)
}

pub async fn find_active_loan_id(db: &PgPool, doc_id: Uuid) -> AppResult<Option<Uuid>> {
    let id: Option<Uuid> = sqlx::query_scalar(
        "SELECT id FROM loans WHERE document_id = $1 AND status = 'active' LIMIT 1",
    )
    .bind(doc_id)
    .fetch_optional(db)
    .await?;
    Ok(id)
}

pub async fn has_active_loan(db: &PgPool, doc_id: Uuid) -> AppResult<bool> {
    Ok(find_active_loan_id(db, doc_id).await?.is_some())
}

async fn next_code(tx: &mut sqlx::Transaction<'_, Postgres>, year: i32) -> AppResult<String> {
    let pattern = format!("DOC-{}-%", year);
    // Substring desde la posición 10 en adelante = 6 dígitos numéricos
    let max_num: Option<i32> = sqlx::query_scalar(
        "SELECT MAX(CAST(SUBSTRING(code FROM 10) AS INTEGER))
         FROM documents WHERE code LIKE $1",
    )
    .bind(&pattern)
    .fetch_one(&mut **tx)
    .await?;
    Ok(format!("DOC-{}-{:06}", year, max_num.unwrap_or(0) + 1))
}

#[allow(clippy::too_many_arguments)]
pub async fn create(
    db: &PgPool,
    title: String,
    document_type_id: Uuid,
    committee_id: Option<Uuid>,
    period: Option<String>,
    document_date: Option<chrono::NaiveDate>,
    author_person_id: Option<Uuid>,
    responsible_person_id: Option<Uuid>,
    location_id: Option<Uuid>,
    confidentiality: Option<crate::models::document::ConfidentialityLevel>,
    body_md: Option<String>,
    notes: Option<String>,
    code_input: Option<String>,
) -> AppResult<Document> {
    let mut tx = db.begin().await?;

    let code = match code_input {
        Some(c) if !c.trim().is_empty() => Some(c.trim().to_string()),
        _ => Some(next_code(&mut tx, Utc::now().year()).await?),
    };

    let conf = confidentiality.unwrap_or(crate::models::document::ConfidentialityLevel::Internal);

    let sql = format!(
        "INSERT INTO documents
          (code, title, document_type_id, committee_id, period, document_date,
           author_person_id, responsible_person_id, location_id, confidentiality,
           body_md, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         RETURNING {COLS}"
    );

    let doc: Document = sqlx::query_as(&sql)
        .bind(code)
        .bind(title)
        .bind(document_type_id)
        .bind(committee_id)
        .bind(period)
        .bind(document_date)
        .bind(author_person_id)
        .bind(responsible_person_id)
        .bind(location_id)
        .bind(conf)
        .bind(body_md)
        .bind(notes)
        .fetch_one(&mut *tx)
        .await?;

    tx.commit().await?;
    Ok(doc)
}

pub async fn update(
    db: &PgPool,
    id: Uuid,
    current: Document,
    req: &UpdateDocumentRequest,
) -> AppResult<Document> {
    let title = req.title.clone().unwrap_or(current.title);
    let document_type_id = req.document_type_id.unwrap_or(current.document_type_id);
    let committee_id = match req.committee_id {
        Some(v) => v,
        None => current.committee_id,
    };
    let period = match &req.period {
        Some(v) => v.clone(),
        None => current.period,
    };
    let document_date = match req.document_date {
        Some(v) => v,
        None => current.document_date,
    };
    let author_person_id = match req.author_person_id {
        Some(v) => v,
        None => current.author_person_id,
    };
    let responsible_person_id = match req.responsible_person_id {
        Some(v) => v,
        None => current.responsible_person_id,
    };
    let location_id = match req.location_id {
        Some(v) => v,
        None => current.location_id,
    };
    let confidentiality = req.confidentiality.unwrap_or(current.confidentiality);
    let notes = match &req.notes {
        Some(v) => v.clone(),
        None => current.notes,
    };

    let sql = format!(
        "UPDATE documents SET
            title = $1, document_type_id = $2, committee_id = $3, period = $4,
            document_date = $5, author_person_id = $6, responsible_person_id = $7,
            location_id = $8, confidentiality = $9, notes = $10
         WHERE id = $11 AND deleted_at IS NULL
         RETURNING {COLS}"
    );

    let doc: Document = sqlx::query_as(&sql)
        .bind(title)
        .bind(document_type_id)
        .bind(committee_id)
        .bind(period)
        .bind(document_date)
        .bind(author_person_id)
        .bind(responsible_person_id)
        .bind(location_id)
        .bind(confidentiality)
        .bind(notes)
        .bind(id)
        .fetch_one(db)
        .await?;

    Ok(doc)
}

pub async fn set_status(
    db: &PgPool,
    id: Uuid,
    new_status: DocumentStatus,
    location_id: Option<Uuid>,
) -> AppResult<Document> {
    let sql = format!(
        "UPDATE documents SET status = $1, location_id = COALESCE($2, location_id)
         WHERE id = $3 AND deleted_at IS NULL
         RETURNING {COLS}"
    );
    let doc: Document = sqlx::query_as(&sql)
        .bind(new_status)
        .bind(location_id)
        .bind(id)
        .fetch_one(db)
        .await?;
    Ok(doc)
}

pub async fn soft_delete(db: &PgPool, id: Uuid) -> AppResult<()> {
    let res = sqlx::query(
        "UPDATE documents SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL",
    )
    .bind(id)
    .execute(db)
    .await?;
    if res.rows_affected() == 0 {
        return Err(AppError::not_found("NOT_FOUND", "Documento no encontrado"));
    }
    Ok(())
}

pub async fn list(db: &PgPool, f: &DocumentFilter) -> AppResult<(Vec<(Document, Option<Uuid>)>, i64)> {
    let mut qb = QueryBuilder::<Postgres>::new("");

    qb.push("SELECT d.id, d.code, d.title, d.document_type_id, d.committee_id, d.period,
                    d.document_date, d.author_person_id, d.responsible_person_id, d.location_id,
                    d.confidentiality, d.status, d.current_version, d.body_md, d.notes,
                    d.deleted_at, d.created_at, d.updated_at,
                    l.id AS active_loan_id,
                    COUNT(*) OVER() AS total
             FROM documents d
             LEFT JOIN loans l ON l.document_id = d.id AND l.status = 'active'
             WHERE d.deleted_at IS NULL");

    if let Some(q) = &f.q {
        let pattern = format!("%{}%", q);
        qb.push(" AND (d.title ILIKE ").push_bind(pattern.clone())
          .push(" OR COALESCE(d.notes,'') ILIKE ").push_bind(pattern.clone())
          .push(" OR COALESCE(d.code,'') ILIKE ").push_bind(pattern)
          .push(")");
    }
    if let Some(s) = f.status {
        qb.push(" AND d.status = ").push_bind(s);
    }
    if let Some(t) = f.document_type_id {
        qb.push(" AND d.document_type_id = ").push_bind(t);
    }
    if let Some(c) = f.committee_id {
        qb.push(" AND d.committee_id = ").push_bind(c);
    }
    if let Some(l) = f.location_id {
        qb.push(" AND d.location_id = ").push_bind(l);
    }
    if let Some(p) = &f.period {
        qb.push(" AND d.period = ").push_bind(p.clone());
    }

    qb.push(" ORDER BY d.created_at DESC");
    qb.push(" LIMIT ").push_bind(f.per_page as i64);
    qb.push(" OFFSET ").push_bind(((f.page - 1) * f.per_page) as i64);

    let rows: Vec<DocumentWithTotal> = qb.build_query_as::<DocumentWithTotal>().fetch_all(db).await?;
    let total = rows.first().map(|r| r.total).unwrap_or(0);
    let docs = rows.into_iter().map(Into::into).collect();
    Ok((docs, total))
}