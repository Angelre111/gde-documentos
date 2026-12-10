use chrono::{DateTime, Utc};
use sqlx::{FromRow, PgPool, Postgres, QueryBuilder};
use uuid::Uuid;

use crate::models::intake::IntakeStatus;
use crate::schemas::intake::IntakeListQuery;

#[derive(Debug, Clone, FromRow)]
pub struct IntakeItemWithRelations {
    pub id: Uuid,
    pub description: String,
    pub delivered_by_person_id: Option<Uuid>,
    pub delivered_by_name: Option<String>,
    pub delivered_by_text: Option<String>,
    pub received_at: DateTime<Utc>,
    pub due_at: Option<DateTime<Utc>>,
    pub status: IntakeStatus,
    pub target_document_type_id: Option<Uuid>,
    pub target_document_type_name: Option<String>,
    pub linked_document_id: Option<Uuid>,
    pub linked_document_code: Option<String>,
    pub resolution_note: Option<String>,
    pub closed_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

const SELECT_WITH_JOINS: &str = r#"
SELECT i.id,
       i.description,
       i.delivered_by_person_id,
       p.full_name       AS delivered_by_name,
       i.delivered_by_text,
       i.received_at,
       i.due_at,
       i.status,
       i.target_document_type_id,
       dt.name           AS target_document_type_name,
       i.linked_document_id,
       d.code            AS linked_document_code,
       i.resolution_note,
       i.closed_at,
       i.created_at,
       i.updated_at
FROM intake_items i
LEFT JOIN people         p  ON p.id  = i.delivered_by_person_id
LEFT JOIN document_types dt ON dt.id = i.target_document_type_id
LEFT JOIN documents      d  ON d.id  = i.linked_document_id
"#;

pub struct IntakeRepository;

impl IntakeRepository {
    pub async fn create(
        db: &PgPool,
        description: String,
        delivered_by_person_id: Option<Uuid>,
        delivered_by_text: Option<String>,
        due_at: Option<DateTime<Utc>>,
        target_document_type_id: Option<Uuid>,
    ) -> Result<IntakeItemWithRelations, sqlx::Error> {
        let id: Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO intake_items
                (description, delivered_by_person_id, delivered_by_text,
                 due_at, target_document_type_id)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING id
            "#,
        )
        .bind(description)
        .bind(delivered_by_person_id)
        .bind(delivered_by_text)
        .bind(due_at)
        .bind(target_document_type_id)
        .fetch_one(db)
        .await?;

        Self::find_by_id(db, id)
            .await?
            .ok_or_else(|| sqlx::Error::RowNotFound)
    }

    pub async fn find_by_id(
        db: &PgPool,
        id: Uuid,
    ) -> Result<Option<IntakeItemWithRelations>, sqlx::Error> {
        let sql = format!("{SELECT_WITH_JOINS} WHERE i.id = $1");
        sqlx::query_as::<_, IntakeItemWithRelations>(&sql)
            .bind(id)
            .fetch_optional(db)
            .await
    }

    pub async fn list(
        db: &PgPool,
        q: &IntakeListQuery,
    ) -> Result<Vec<IntakeItemWithRelations>, sqlx::Error> {
        let mut qb: QueryBuilder<'_, Postgres> = QueryBuilder::new(SELECT_WITH_JOINS);
        let mut first = true;

        if let Some(status) = q.status {
            qb.push(if first { " WHERE " } else { " AND " });
            first = false;
            qb.push("i.status = ").push_bind(status);
        }

        if let Some(needle) = q
            .q
            .as_deref()
            .map(str::trim)
            .filter(|s| !s.is_empty())
        {
            qb.push(if first { " WHERE " } else { " AND " });
            #[allow(unused_assignments)]
            {
                first = false;
            }
            qb.push("i.description ILIKE ")
                .push_bind(format!("%{}%", needle));
        }

        qb.push(" ORDER BY i.received_at DESC");

        qb.build_query_as::<IntakeItemWithRelations>()
            .fetch_all(db)
            .await
    }

    /// `UPDATE` genérico tras validación de transición en el service.
    pub async fn update_status(
        db: &PgPool,
        id: Uuid,
        status: IntakeStatus,
        resolution_note: Option<String>,
        linked_document_id: Option<Uuid>,
        set_closed_at: bool,
    ) -> Result<Option<IntakeItemWithRelations>, sqlx::Error> {
        let updated_id: Option<Uuid> = sqlx::query_scalar(
            r#"
            UPDATE intake_items
               SET status             = $2,
                   resolution_note    = COALESCE($3, resolution_note),
                   linked_document_id = COALESCE($4, linked_document_id),
                   closed_at          = CASE WHEN $5 THEN now() ELSE closed_at END
             WHERE id = $1
            RETURNING id
            "#,
        )
        .bind(id)
        .bind(status)
        .bind(resolution_note)
        .bind(linked_document_id)
        .bind(set_closed_at)
        .fetch_optional(db)
        .await?;

        match updated_id {
            Some(id) => Self::find_by_id(db, id).await,
            None => Ok(None),
        }
    }

    pub async fn update_description(
        db: &PgPool,
        id: Uuid,
        description: String,
    ) -> Result<Option<IntakeItemWithRelations>, sqlx::Error> {
        let updated_id: Option<Uuid> = sqlx::query_scalar(
            "UPDATE intake_items SET description = $2 WHERE id = $1 RETURNING id",
        )
        .bind(id)
        .bind(description)
        .fetch_optional(db)
        .await?;

        match updated_id {
            Some(id) => Self::find_by_id(db, id).await,
            None => Ok(None),
        }
    }
}