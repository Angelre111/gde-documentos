use serde::Deserialize;
use uuid::Uuid;
use validator::Validate;

#[derive(Debug, Deserialize, Validate)]
pub struct CreateDocumentTypeRequest {
    #[validate(length(min = 1, message = "name requerido"))]
    pub name:        String,
    pub description: Option<String>,
    pub sort_order:  Option<i32>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdateDocumentTypeRequest {
    pub name:        Option<String>,
    pub description: Option<Option<String>>,
    pub sort_order:  Option<i32>,
    pub active:      Option<bool>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct CreateLocationRequest {
    #[validate(length(min = 1, message = "name requerido"))]
    pub name:      String,
    pub code:      Option<String>,
    pub parent_id: Option<Uuid>,
    pub notes:     Option<String>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdateLocationRequest {
    pub name:      Option<String>,
    pub code:      Option<Option<String>>,
    pub parent_id: Option<Option<Uuid>>,
    pub notes:     Option<Option<String>>,
    pub active:    Option<bool>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct CreatePersonRequest {
    #[validate(length(min = 1, message = "full_name requerido"))]
    pub full_name: String,
    pub role:      Option<String>,
    pub email:     Option<String>,
    pub phone:     Option<String>,
    pub notes:     Option<String>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdatePersonRequest {
    pub full_name: Option<String>,
    pub role:      Option<Option<String>>,
    pub email:     Option<Option<String>>,
    pub phone:     Option<Option<String>>,
    pub notes:     Option<Option<String>>,
    pub active:    Option<bool>,
}

#[derive(Debug, Deserialize)]
pub struct ListQuery {
    pub q: Option<String>,
    #[serde(default)]
    pub include_inactive: bool,
}