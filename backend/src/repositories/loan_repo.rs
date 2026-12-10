use chrono::{DateTime, Utc};
use sqlx::{FromRow, PgPool, Postgres, QueryBuilder};
use uuid::Uuid;

use crate::models::loan::LoanStatus;
use crate::schemas::loan::LoanListQuery;

#[derive(Debug, Clone, FromRow)]
pub struct LoanWithRelations {
    pub id: Uuid,
    pub document_id: Uuid,
    pub document_code: Option<String>,
    pub document_title: Option<String>,
    pub borrower_person_id: Uuid,
    pub borrower_name: Option<String>,
    pub loaned_at: DateTime<Utc>,
    pub due_at: DateTime<Utc>,
    pub returned_at: Option<DateTime<Utc>>,
    pub status: LoanStatus,
    pub authorization_note: Option<String>,
    pub notes: Option<String>,
    pub created_by: Option<Uuid>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

const SELECT_WITH_JOINS: &str = r#"
SELECT l.id,
       l.document_id,
       d.code  AS document_code,
       d.title AS document_title,
       l.borrower_person_id,
       p.full_name AS borrower_name,
       l.loaned_at,
       l.due_at,
       l.returned_at,
       l.status,
       l.authorization_note,
       l.notes,
       l.created_by,
       l.created_at,
       l.updated_at
FROM loans l
JOIN documents d ON d.id = l.document_id
JOIN people    p ON p.id = l.borrower_person_id
"#;

pub struct LoanRepository;

impl LoanRepository {
    pub async fn create(
        db: &PgPool,
        document_id: Uuid,
        borrower_person_id: Uuid,
        due_at: DateTime<Utc>,
        authorization_note: Option<String>,
        notes: Option<String>,
        created_by: Uuid,
    ) -> Result<LoanWithRelations, sqlx::Error> {
        let id: Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO loans
                (document_id, borrower_person_id, due_at,
                 authorization_note, notes, created_by)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING id
            "#,
        )
        .bind(document_id)
        .bind(borrower_person_id)
        .bind(due_at)
        .bind(authorization_note)
        .bind(notes)
        .bind(created_by)
        .fetch_one(db)
        .await?;

        Self::find_by_id(db, id)
            .await?
            .ok_or_else(|| sqlx::Error::RowNotFound)
    }

    pub async fn find_by_id(
        db: &PgPool,
        id: Uuid,
    ) -> Result<Option<LoanWithRelations>, sqlx::Error> {
        let sql = format!("{SELECT_WITH_JOINS} WHERE l.id = $1");
        sqlx::query_as::<_, LoanWithRelations>(&sql)
            .bind(id)
            .fetch_optional(db)
            .await
    }

    pub async fn find_active_by_document(
        db: &PgPool,
        document_id: Uuid,
    ) -> Result<Option<LoanWithRelations>, sqlx::Error> {
        let sql = format!(
            "{SELECT_WITH_JOINS} WHERE l.document_id = $1 AND l.status = 'active' LIMIT 1"
        );
        sqlx::query_as::<_, LoanWithRelations>(&sql)
            .bind(document_id)
            .fetch_optional(db)
            .await
    }

    pub async fn list(
        db: &PgPool,
        q: &LoanListQuery,
    ) -> Result<Vec<LoanWithRelations>, sqlx::Error> {
        let mut qb: QueryBuilder<'_, Postgres> = QueryBuilder::new(SELECT_WITH_JOINS);
        let mut first = true;

        if let Some(status) = q.status {
            qb.push(if first { " WHERE " } else { " AND " });
            first = false;
            qb.push("l.status = ").push_bind(status);
        }

        if q.overdue.unwrap_or(false) {
            qb.push(if first { " WHERE " } else { " AND " });
            first = false;
            qb.push("l.status = 'active' AND l.due_at < now()");
        }

        if let Some(borrower) = q.borrower_id {
            qb.push(if first { " WHERE " } else { " AND " });
            first = false;
            qb.push("l.borrower_person_id = ").push_bind(borrower);
        }

        if let Some(doc) = q.document_id {
            qb.push(if first { " WHERE " } else { " AND " });
            first = false;
            qb.push("l.document_id = ").push_bind(doc);
        }

        qb.push(" ORDER BY l.loaned_at DESC");

        qb.build_query_as::<LoanWithRelations>()
            .fetch_all(db)
            .await
    }

    /// Devuelve `None` si el préstamo no estaba `active` (ya devuelto/cancelado).
    pub async fn return_loan(
        db: &PgPool,
        id: Uuid,
        notes: Option<String>,
    ) -> Result<Option<LoanWithRelations>, sqlx::Error> {
        let updated_id: Option<Uuid> = sqlx::query_scalar(
            r#"
            UPDATE loans
               SET status      = 'returned',
                   returned_at = now(),
                   notes       = CASE
                                   WHEN $2::text IS NULL     THEN notes
                                   WHEN notes IS NULL        THEN $2
                                   ELSE notes || E'\n' || $2
                                 END
             WHERE id = $1 AND status = 'active'
            RETURNING id
            "#,
        )
        .bind(id)
        .bind(notes)
        .fetch_optional(db)
        .await?;

        match updated_id {
            Some(id) => Self::find_by_id(db, id).await,
            None => Ok(None),
        }
    }

    /// Cancela y **anexa** el motivo a `notes` (no hay columna `cancel_reason`).
    pub async fn cancel_loan(
        db: &PgPool,
        id: Uuid,
        reason: String,
    ) -> Result<Option<LoanWithRelations>, sqlx::Error> {
        let tagged = format!("Cancelado: {}", reason.trim());
        let updated_id: Option<Uuid> = sqlx::query_scalar(
            r#"
            UPDATE loans
               SET status = 'cancelled',
                   notes  = CASE
                              WHEN notes IS NULL THEN $2
                              ELSE notes || E'\n' || $2
                            END
             WHERE id = $1 AND status = 'active'
            RETURNING id
            "#,
        )
        .bind(id)
        .bind(tagged)
        .fetch_optional(db)
        .await?;

        match updated_id {
            Some(id) => Self::find_by_id(db, id).await,
            None => Ok(None),
        }
    }
}