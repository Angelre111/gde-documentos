use chrono::{DateTime, Utc};
use sqlx::{FromRow, PgPool};
use uuid::Uuid;

#[derive(Debug, Clone, FromRow)]
pub struct DocumentVersionWithRelations {
    pub id: Uuid,
    pub document_id: Uuid,
    pub version_number: i32,
    pub title: String,
    pub body_md: Option<String>,
    pub change_summary: Option<String>,
    pub created_by: Option<Uuid>,
    pub created_by_email: Option<String>,
    pub created_at: DateTime<Utc>,
}

const SELECT_WITH_RELATIONS: &str = r#"
SELECT v.id,
       v.document_id,
       v.version_number,
       v.title,
       v.body_md,
       v.change_summary,
       v.created_by,
       au.email AS created_by_email,
       v.created_at
FROM document_versions v
LEFT JOIN admin_users au ON au.id = v.created_by
"#;

pub struct DocumentVersionRepository;

impl DocumentVersionRepository {
    pub async fn find_by_id(
        db: &PgPool,
        id: Uuid,
    ) -> Result<Option<DocumentVersionWithRelations>, sqlx::Error> {
        let sql = format!("{SELECT_WITH_RELATIONS} WHERE v.id = $1");
        sqlx::query_as::<_, DocumentVersionWithRelations>(&sql)
            .bind(id)
            .fetch_optional(db)
            .await
    }

    pub async fn find_by_version_number(
        db: &PgPool,
        document_id: Uuid,
        version_number: i32,
    ) -> Result<Option<DocumentVersionWithRelations>, sqlx::Error> {
        let sql = format!(
            "{SELECT_WITH_RELATIONS} WHERE v.document_id = $1 AND v.version_number = $2"
        );
        sqlx::query_as::<_, DocumentVersionWithRelations>(&sql)
            .bind(document_id)
            .bind(version_number)
            .fetch_optional(db)
            .await
    }

    pub async fn list_for_document(
        db: &PgPool,
        document_id: Uuid,
    ) -> Result<Vec<DocumentVersionWithRelations>, sqlx::Error> {
        let sql = format!(
            "{SELECT_WITH_RELATIONS} WHERE v.document_id = $1 ORDER BY v.version_number DESC"
        );
        sqlx::query_as::<_, DocumentVersionWithRelations>(&sql)
            .bind(document_id)
            .fetch_all(db)
            .await
    }
}