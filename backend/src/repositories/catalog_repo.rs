use sqlx::PgPool;
use uuid::Uuid;

use crate::error::AppResult;
use crate::models::catalog::{DocumentType, Location, Person};

// ============================================================
// DOCUMENT TYPES
// ============================================================
const DT_COLS: &str = "id, name, description, sort_order, active, deleted_at, created_at, updated_at";

pub async fn list_document_types(db: &PgPool, q: Option<String>, include_inactive: bool)
    -> AppResult<Vec<DocumentType>>
{
    let pattern = q.map(|s| format!("%{}%", s.trim()));
    let sql = format!(
        "SELECT {DT_COLS} FROM document_types
         WHERE deleted_at IS NULL
           AND ($1::bool OR active = true)
           AND ($2::text IS NULL OR name ILIKE $2)
         ORDER BY sort_order ASC, name ASC"
    );
    Ok(sqlx::query_as::<_, DocumentType>(&sql)
        .bind(include_inactive).bind(pattern)
        .fetch_all(db).await?)
}

pub async fn create_document_type(db: &PgPool, name: String, description: Option<String>, sort_order: i32)
    -> AppResult<DocumentType>
{
    let sql = format!(
        "INSERT INTO document_types (name, description, sort_order)
         VALUES ($1,$2,$3) RETURNING {DT_COLS}"
    );
    Ok(sqlx::query_as(&sql).bind(name).bind(description).bind(sort_order).fetch_one(db).await?)
}

pub async fn update_document_type(
    db: &PgPool, id: Uuid,
    name: Option<String>, description: Option<Option<String>>,
    sort_order: Option<i32>, active: Option<bool>,
) -> AppResult<DocumentType> {
    let has_desc = description.is_some();
    let desc_val = description.flatten();
    let sql = format!(
        "UPDATE document_types SET
           name = COALESCE($1, name),
           description = CASE WHEN $2::bool THEN $3 ELSE description END,
           sort_order = COALESCE($4, sort_order),
           active = COALESCE($5, active)
         WHERE id = $6 AND deleted_at IS NULL
         RETURNING {DT_COLS}"
    );
    Ok(sqlx::query_as(&sql)
        .bind(name).bind(has_desc).bind(desc_val).bind(sort_order).bind(active).bind(id)
        .fetch_one(db).await?)
}

pub async fn find_document_type(db: &PgPool, id: Uuid) -> AppResult<Option<DocumentType>> {
    let sql = format!("SELECT {DT_COLS} FROM document_types WHERE id = $1");
    Ok(sqlx::query_as(&sql).bind(id).fetch_optional(db).await?)
}

pub async fn count_documents_using_type(db: &PgPool, id: Uuid) -> AppResult<i64> {
    Ok(sqlx::query_scalar(
        "SELECT COUNT(*) FROM documents WHERE document_type_id = $1 AND deleted_at IS NULL"
    ).bind(id).fetch_one(db).await?)
}

pub async fn soft_delete_document_type(db: &PgPool, id: Uuid) -> AppResult<()> {
    sqlx::query("UPDATE document_types SET deleted_at = now(), active = false WHERE id = $1")
        .bind(id).execute(db).await?;
    Ok(())
}

// ============================================================
// LOCATIONS
// ============================================================
const LOC_COLS: &str = "id, name, code, parent_id, active, notes, deleted_at, created_at, updated_at";

pub async fn list_locations(db: &PgPool, q: Option<String>, include_inactive: bool)
    -> AppResult<Vec<Location>>
{
    let pattern = q.map(|s| format!("%{}%", s.trim()));
    let sql = format!(
        "SELECT {LOC_COLS} FROM locations
         WHERE deleted_at IS NULL
           AND ($1::bool OR active = true)
           AND ($2::text IS NULL OR name ILIKE $2 OR COALESCE(code,'') ILIKE $2)
         ORDER BY name ASC"
    );
    Ok(sqlx::query_as::<_, Location>(&sql)
        .bind(include_inactive).bind(pattern)
        .fetch_all(db).await?)
}

pub async fn create_location(
    db: &PgPool, name: String, code: Option<String>,
    parent_id: Option<Uuid>, notes: Option<String>,
) -> AppResult<Location> {
    let sql = format!(
        "INSERT INTO locations (name, code, parent_id, notes)
         VALUES ($1,$2,$3,$4) RETURNING {LOC_COLS}"
    );
    Ok(sqlx::query_as(&sql).bind(name).bind(code).bind(parent_id).bind(notes).fetch_one(db).await?)
}

pub async fn update_location(
    db: &PgPool, id: Uuid,
    name: Option<String>, code: Option<Option<String>>,
    parent_id: Option<Option<Uuid>>, notes: Option<Option<String>>, active: Option<bool>,
) -> AppResult<Location> {
    let has_code = code.is_some();
    let code_val = code.flatten();
    let has_parent = parent_id.is_some();
    let parent_val = parent_id.flatten();
    let has_notes = notes.is_some();
    let notes_val = notes.flatten();
    let sql = format!(
        "UPDATE locations SET
           name      = COALESCE($1, name),
           code      = CASE WHEN $2::bool THEN $3 ELSE code END,
           parent_id = CASE WHEN $4::bool THEN $5 ELSE parent_id END,
           notes     = CASE WHEN $6::bool THEN $7 ELSE notes END,
           active    = COALESCE($8, active)
         WHERE id = $9 AND deleted_at IS NULL
         RETURNING {LOC_COLS}"
    );
    Ok(sqlx::query_as(&sql)
        .bind(name)
        .bind(has_code).bind(code_val)
        .bind(has_parent).bind(parent_val)
        .bind(has_notes).bind(notes_val)
        .bind(active).bind(id)
        .fetch_one(db).await?)
}

pub async fn find_location(db: &PgPool, id: Uuid) -> AppResult<Option<Location>> {
    let sql = format!("SELECT {LOC_COLS} FROM locations WHERE id = $1");
    Ok(sqlx::query_as(&sql).bind(id).fetch_optional(db).await?)
}

pub async fn count_documents_using_location(db: &PgPool, id: Uuid) -> AppResult<i64> {
    Ok(sqlx::query_scalar(
        "SELECT COUNT(*) FROM documents WHERE location_id = $1 AND deleted_at IS NULL"
    ).bind(id).fetch_one(db).await?)
}

pub async fn soft_delete_location(db: &PgPool, id: Uuid) -> AppResult<()> {
    sqlx::query("UPDATE locations SET deleted_at = now(), active = false WHERE id = $1")
        .bind(id).execute(db).await?;
    Ok(())
}

// ============================================================
// PEOPLE
// ============================================================
const PPL_COLS: &str = "id, full_name, role, email, phone, active, notes, deleted_at, created_at, updated_at";

pub async fn list_people(db: &PgPool, q: Option<String>, include_inactive: bool)
    -> AppResult<Vec<Person>>
{
    let pattern = q.map(|s| format!("%{}%", s.trim()));
    let sql = format!(
        "SELECT {PPL_COLS} FROM people
         WHERE deleted_at IS NULL
           AND ($1::bool OR active = true)
           AND ($2::text IS NULL OR full_name ILIKE $2)
         ORDER BY full_name ASC"
    );
    Ok(sqlx::query_as::<_, Person>(&sql)
        .bind(include_inactive).bind(pattern)
        .fetch_all(db).await?)
}

pub async fn create_person(
    db: &PgPool, full_name: String, role: Option<String>,
    email: Option<String>, phone: Option<String>, notes: Option<String>,
) -> AppResult<Person> {
    let sql = format!(
        "INSERT INTO people (full_name, role, email, phone, notes)
         VALUES ($1,$2,$3,$4,$5) RETURNING {PPL_COLS}"
    );
    Ok(sqlx::query_as(&sql)
        .bind(full_name).bind(role).bind(email).bind(phone).bind(notes)
        .fetch_one(db).await?)
}

pub async fn update_person(
    db: &PgPool, id: Uuid,
    full_name: Option<String>,
    role: Option<Option<String>>, email: Option<Option<String>>,
    phone: Option<Option<String>>, notes: Option<Option<String>>, active: Option<bool>,
) -> AppResult<Person> {
    let has_role = role.is_some();
    let role_val = role.flatten();
    let has_email = email.is_some();
    let email_val = email.flatten();
    let has_phone = phone.is_some();
    let phone_val = phone.flatten();
    let has_notes = notes.is_some();
    let notes_val = notes.flatten();
    let sql = format!(
        "UPDATE people SET
           full_name = COALESCE($1, full_name),
           role      = CASE WHEN $2::bool THEN $3 ELSE role END,
           email     = CASE WHEN $4::bool THEN $5 ELSE email END,
           phone     = CASE WHEN $6::bool THEN $7 ELSE phone END,
           notes     = CASE WHEN $8::bool THEN $9 ELSE notes END,
           active    = COALESCE($10, active)
         WHERE id = $11 AND deleted_at IS NULL
         RETURNING {PPL_COLS}"
    );
    Ok(sqlx::query_as(&sql)
        .bind(full_name)
        .bind(has_role).bind(role_val)
        .bind(has_email).bind(email_val)
        .bind(has_phone).bind(phone_val)
        .bind(has_notes).bind(notes_val)
        .bind(active).bind(id)
        .fetch_one(db).await?)
}

pub async fn find_person(db: &PgPool, id: Uuid) -> AppResult<Option<Person>> {
    let sql = format!("SELECT {PPL_COLS} FROM people WHERE id = $1");
    Ok(sqlx::query_as(&sql).bind(id).fetch_optional(db).await?)
}

pub async fn count_references_person(db: &PgPool, id: Uuid) -> AppResult<i64> {
    let n: i64 = sqlx::query_scalar(
        "SELECT
           (SELECT COUNT(*) FROM documents WHERE (author_person_id = $1 OR responsible_person_id = $1) AND deleted_at IS NULL)
         + (SELECT COUNT(*) FROM committees WHERE coordinator_id = $1 AND deleted_at IS NULL)
         + (SELECT COUNT(*) FROM loans WHERE borrower_person_id = $1 AND status = 'active')"
    ).bind(id).fetch_one(db).await?;
    Ok(n)
}

pub async fn soft_delete_person(db: &PgPool, id: Uuid) -> AppResult<()> {
    sqlx::query("UPDATE people SET deleted_at = now(), active = false WHERE id = $1")
        .bind(id).execute(db).await?;
    Ok(())
}