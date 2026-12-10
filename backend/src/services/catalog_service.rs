use sqlx::PgPool;
use uuid::Uuid;

use crate::error::{AppError, AppResult};
use crate::models::catalog::{DocumentType, Location, Person};
use crate::repositories::catalog_repo;
use crate::schemas::catalog::*;

// ---- DOCUMENT TYPES ----

pub async fn list_document_types(db: &PgPool, q: Option<String>, include_inactive: bool)
    -> AppResult<Vec<DocumentType>>
{
    catalog_repo::list_document_types(db, q, include_inactive).await
}

pub async fn create_document_type(db: &PgPool, req: CreateDocumentTypeRequest)
    -> AppResult<DocumentType>
{
    catalog_repo::create_document_type(
        db, req.name.trim().to_string(), req.description,
        req.sort_order.unwrap_or(0),
    ).await
}

pub async fn update_document_type(db: &PgPool, id: Uuid, req: UpdateDocumentTypeRequest)
    -> AppResult<DocumentType>
{
    catalog_repo::update_document_type(db, id, req.name, req.description, req.sort_order, req.active).await
}

pub async fn delete_document_type(db: &PgPool, id: Uuid) -> AppResult<()> {
    if catalog_repo::find_document_type(db, id).await?.is_none() {
        return Err(AppError::not_found("NOT_FOUND", "Tipo de documento no encontrado"));
    }
    if catalog_repo::count_documents_using_type(db, id).await? > 0 {
        return Err(AppError::conflict(
            "IN_USE",
            "No se puede eliminar: hay documentos con este tipo",
        ));
    }
    catalog_repo::soft_delete_document_type(db, id).await
}

// ---- LOCATIONS ----

pub async fn list_locations(db: &PgPool, q: Option<String>, include_inactive: bool)
    -> AppResult<Vec<Location>>
{
    catalog_repo::list_locations(db, q, include_inactive).await
}

pub async fn create_location(db: &PgPool, req: CreateLocationRequest) -> AppResult<Location> {
    catalog_repo::create_location(
        db, req.name.trim().to_string(), req.code, req.parent_id, req.notes,
    ).await
}

pub async fn update_location(db: &PgPool, id: Uuid, req: UpdateLocationRequest) -> AppResult<Location> {
    catalog_repo::update_location(db, id, req.name, req.code, req.parent_id, req.notes, req.active).await
}

pub async fn delete_location(db: &PgPool, id: Uuid) -> AppResult<()> {
    if catalog_repo::find_location(db, id).await?.is_none() {
        return Err(AppError::not_found("NOT_FOUND", "Ubicación no encontrada"));
    }
    if catalog_repo::count_documents_using_location(db, id).await? > 0 {
        return Err(AppError::conflict(
            "IN_USE",
            "No se puede eliminar: hay documentos en esta ubicación",
        ));
    }
    catalog_repo::soft_delete_location(db, id).await
}

// ---- PEOPLE ----

pub async fn list_people(db: &PgPool, q: Option<String>, include_inactive: bool)
    -> AppResult<Vec<Person>>
{
    catalog_repo::list_people(db, q, include_inactive).await
}

pub async fn create_person(db: &PgPool, req: CreatePersonRequest) -> AppResult<Person> {
    catalog_repo::create_person(
        db, req.full_name.trim().to_string(), req.role, req.email, req.phone, req.notes,
    ).await
}

pub async fn update_person(db: &PgPool, id: Uuid, req: UpdatePersonRequest) -> AppResult<Person> {
    catalog_repo::update_person(db, id, req.full_name, req.role, req.email, req.phone, req.notes, req.active).await
}

pub async fn delete_person(db: &PgPool, id: Uuid) -> AppResult<()> {
    if catalog_repo::find_person(db, id).await?.is_none() {
        return Err(AppError::not_found("NOT_FOUND", "Persona no encontrada"));
    }
    if catalog_repo::count_references_person(db, id).await? > 0 {
        return Err(AppError::conflict(
            "IN_USE",
            "No se puede eliminar: la persona tiene referencias (documentos, comités o préstamos)",
        ));
    }
    catalog_repo::soft_delete_person(db, id).await
}