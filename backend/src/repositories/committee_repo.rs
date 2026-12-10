use chrono::{DateTime, NaiveDate, Utc};
use sqlx::{FromRow, PgPool, Postgres, QueryBuilder};
use uuid::Uuid;

use crate::models::committee::{CommitteeStatus, CommitteeKind};
use crate::schemas::committee::{CommitteeListQuery, CommitteeKindListQuery};

#[derive(Debug, Clone, FromRow)]
pub struct CommitteeWithRelations {
    pub id: Uuid,
    pub kind_id: Uuid,
    pub kind_name: Option<String>,
    pub name: String,
    pub period: String,
    pub coordinator_id: Option<Uuid>,
    pub coordinator_name: Option<String>,
    pub status: CommitteeStatus,
    pub start_date: Option<NaiveDate>,
    pub end_date: Option<NaiveDate>,
    pub notes: Option<String>,
    pub member_count: i64,
    pub deleted_at: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, FromRow)]
pub struct CommitteeMemberWithPerson {
    pub committee_id: Uuid,
    pub person_id: Uuid,
    pub person_name: Option<String>,
    pub role: Option<String>,
    pub joined_at: Option<NaiveDate>,
}

const SELECT_COMMITTEE: &str = r#"
SELECT c.id,
       c.kind_id,
       ck.name AS kind_name,
       c.name,
       c.period,
       c.coordinator_id,
       p.full_name AS coordinator_name,
       c.status,
       c.start_date,
       c.end_date,
       c.notes,
       (SELECT COUNT(*) FROM committee_members m WHERE m.committee_id = c.id) AS member_count,
       c.deleted_at,
       c.created_at,
       c.updated_at
FROM committees c
LEFT JOIN committee_kinds ck ON ck.id = c.kind_id
LEFT JOIN people          p  ON p.id  = c.coordinator_id
"#;

pub struct CommitteeRepository;

impl CommitteeRepository {
    // ---------- committees ----------

    pub async fn create(
        db: &PgPool,
        kind_id: Uuid,
        name: String,
        period: String,
        coordinator_id: Option<Uuid>,
        start_date: Option<NaiveDate>,
        end_date: Option<NaiveDate>,
        notes: Option<String>,
    ) -> Result<CommitteeWithRelations, sqlx::Error> {
        let id: Uuid = sqlx::query_scalar(
            r#"
            INSERT INTO committees
                (kind_id, name, period, coordinator_id, start_date, end_date, notes)
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
            "#,
        )
        .bind(kind_id)
        .bind(name)
        .bind(period)
        .bind(coordinator_id)
        .bind(start_date)
        .bind(end_date)
        .bind(notes)
        .fetch_one(db)
        .await?;

        Self::find_by_id(db, id)
            .await?
            .ok_or_else(|| sqlx::Error::RowNotFound)
    }

    pub async fn find_by_id(
        db: &PgPool,
        id: Uuid,
    ) -> Result<Option<CommitteeWithRelations>, sqlx::Error> {
        let sql = format!("{SELECT_COMMITTEE} WHERE c.id = $1");
        sqlx::query_as::<_, CommitteeWithRelations>(&sql)
            .bind(id)
            .fetch_optional(db)
            .await
    }

    pub async fn list(
        db: &PgPool,
        q: &CommitteeListQuery,
    ) -> Result<Vec<CommitteeWithRelations>, sqlx::Error> {
        let mut qb: QueryBuilder<'_, Postgres> = QueryBuilder::new(SELECT_COMMITTEE);
        let mut first = true;

        macro_rules! start_where {
            () => {
                qb.push(if first { " WHERE " } else { " AND " });
                #[allow(unused_assignments)]
                { first = false; }
            };
        }

        if !q.include_deleted.unwrap_or(false) {
            start_where!();
            qb.push("c.deleted_at IS NULL");
        }
        if let Some(kind_id) = q.kind_id {
            start_where!();
            qb.push("c.kind_id = ").push_bind(kind_id);
        }
        if let Some(status) = q.status {
            start_where!();
            qb.push("c.status = ").push_bind(status);
        }
        if let Some(period) = q.period.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
            start_where!();
            qb.push("c.period = ").push_bind(period.to_owned());
        }
        if let Some(needle) = q.q.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
            start_where!();
            qb.push("(c.name ILIKE ")
                .push_bind(format!("%{}%", needle))
                .push(" OR c.period ILIKE ")
                .push_bind(format!("%{}%", needle))
                .push(")");
        }

        qb.push(" ORDER BY c.created_at DESC");

        qb.build_query_as::<CommitteeWithRelations>()
            .fetch_all(db)
            .await
    }

    /// Patch parcial — cada campo `None` deja el valor actual.
    pub async fn update(
        db: &PgPool,
        id: Uuid,
        kind_id: Option<Uuid>,
        name: Option<String>,
        period: Option<String>,
        coordinator_id: Option<Uuid>,
        start_date: Option<NaiveDate>,
        end_date: Option<NaiveDate>,
        notes: Option<String>,
        replace_coordinator: bool,
        replace_dates: bool,
        replace_notes: bool,
    ) -> Result<Option<CommitteeWithRelations>, sqlx::Error> {
        let updated: Option<Uuid> = sqlx::query_scalar(
            r#"
            UPDATE committees
               SET kind_id        = COALESCE($2, kind_id),
                   name           = COALESCE($3, name),
                   period         = COALESCE($4, period),
                   coordinator_id = CASE WHEN $9  THEN $5  ELSE coordinator_id END,
                   start_date     = CASE WHEN $10 THEN $6  ELSE start_date     END,
                   end_date       = CASE WHEN $10 THEN $7  ELSE end_date       END,
                   notes          = CASE WHEN $11 THEN $8  ELSE notes          END
             WHERE id = $1
            RETURNING id
            "#,
        )
        .bind(id)
        .bind(kind_id)
        .bind(name)
        .bind(period)
        .bind(coordinator_id)
        .bind(start_date)
        .bind(end_date)
        .bind(notes)
        .bind(replace_coordinator)
        .bind(replace_dates)
        .bind(replace_notes)
        .fetch_optional(db)
        .await?;

        match updated {
            Some(id) => Self::find_by_id(db, id).await,
            None => Ok(None),
        }
    }

    pub async fn soft_delete(
        db: &PgPool,
        id: Uuid,
    ) -> Result<Option<Uuid>, sqlx::Error> {
        sqlx::query_scalar(
            "UPDATE committees SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL RETURNING id",
        )
        .bind(id)
        .fetch_optional(db)
        .await
    }

    pub async fn update_status(
        db: &PgPool,
        id: Uuid,
        status: CommitteeStatus,
    ) -> Result<Option<CommitteeWithRelations>, sqlx::Error> {
        let updated: Option<Uuid> = sqlx::query_scalar(
            "UPDATE committees SET status = $2 WHERE id = $1 AND deleted_at IS NULL RETURNING id",
        )
        .bind(id)
        .bind(status)
        .fetch_optional(db)
        .await?;

        match updated {
            Some(id) => Self::find_by_id(db, id).await,
            None => Ok(None),
        }
    }

    // ---------- members ----------

    pub async fn list_members(
        db: &PgPool,
        committee_id: Uuid,
    ) -> Result<Vec<CommitteeMemberWithPerson>, sqlx::Error> {
        sqlx::query_as::<_, CommitteeMemberWithPerson>(
            r#"
            SELECT m.committee_id,
                   m.person_id,
                   p.full_name AS person_name,
                   m.role,
                   m.joined_at
              FROM committee_members m
              LEFT JOIN people p ON p.id = m.person_id
             WHERE m.committee_id = $1
             ORDER BY p.full_name NULLS LAST
            "#,
        )
        .bind(committee_id)
        .fetch_all(db)
        .await
    }

    pub async fn add_member(
        db: &PgPool,
        committee_id: Uuid,
        person_id: Uuid,
        role: Option<String>,
        joined_at: Option<NaiveDate>,
    ) -> Result<u64, sqlx::Error> {
        let res = sqlx::query(
            r#"
            INSERT INTO committee_members (committee_id, person_id, role, joined_at)
            VALUES ($1, $2, $3, $4)
            "#,
        )
        .bind(committee_id)
        .bind(person_id)
        .bind(role)
        .bind(joined_at)
        .execute(db)
        .await?;
        Ok(res.rows_affected())
    }

    pub async fn remove_member(
        db: &PgPool,
        committee_id: Uuid,
        person_id: Uuid,
    ) -> Result<u64, sqlx::Error> {
        let res = sqlx::query(
            "DELETE FROM committee_members WHERE committee_id = $1 AND person_id = $2",
        )
        .bind(committee_id)
        .bind(person_id)
        .execute(db)
        .await?;
        Ok(res.rows_affected())
    }

    // ---------- validaciones cruzadas ----------

    pub async fn kind_exists(
        db: &PgPool,
        kind_id: Uuid,
    ) -> Result<bool, sqlx::Error> {
        let n: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM committee_kinds WHERE id = $1 AND deleted_at IS NULL",
        )
        .bind(kind_id)
        .fetch_one(db)
        .await?;
        Ok(n > 0)
    }

    pub async fn person_exists(
        db: &PgPool,
        person_id: Uuid,
    ) -> Result<bool, sqlx::Error> {
        let n: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM people WHERE id = $1 AND deleted_at IS NULL",
        )
        .bind(person_id)
        .fetch_one(db)
        .await?;
        Ok(n > 0)
    }

    pub async fn active_documents_for_committee(
        db: &PgPool,
        committee_id: Uuid,
    ) -> Result<i64, sqlx::Error> {
        sqlx::query_scalar(
            "SELECT COUNT(*) FROM documents WHERE committee_id = $1 AND deleted_at IS NULL",
        )
        .bind(committee_id)
        .fetch_one(db)
        .await
    }
}

// ============================================================
// committee_kinds — catálogo
// ============================================================

pub struct CommitteeKindRepository;

impl CommitteeKindRepository {
    pub async fn list(
        db: &PgPool,
        q: &CommitteeKindListQuery,
    ) -> Result<Vec<CommitteeKind>, sqlx::Error> {
        let mut qb: QueryBuilder<'_, Postgres> =
            QueryBuilder::new("SELECT id, name, active, deleted_at, created_at, updated_at FROM committee_kinds");
        let mut first = true;

        macro_rules! start_where {
            () => {
                qb.push(if first { " WHERE " } else { " AND " });
                #[allow(unused_assignments)]
                { first = false; }
            };
        }

        if !q.include_deleted.unwrap_or(false) {
            start_where!();
            qb.push("deleted_at IS NULL");
        }
        if !q.include_inactive.unwrap_or(false) {
            start_where!();
            qb.push("active = true");
        }
        if let Some(needle) = q.q.as_deref().map(str::trim).filter(|s| !s.is_empty()) {
            start_where!();
            qb.push("name ILIKE ").push_bind(format!("%{}%", needle));
        }

        qb.push(" ORDER BY name ASC");

        qb.build_query_as::<CommitteeKind>().fetch_all(db).await
    }

    pub async fn find_by_id(
        db: &PgPool,
        id: Uuid,
    ) -> Result<Option<CommitteeKind>, sqlx::Error> {
        sqlx::query_as::<_, CommitteeKind>(
            "SELECT id, name, active, deleted_at, created_at, updated_at FROM committee_kinds WHERE id = $1",
        )
        .bind(id)
        .fetch_optional(db)
        .await
    }

    pub async fn create(db: &PgPool, name: String) -> Result<CommitteeKind, sqlx::Error> {
        sqlx::query_as::<_, CommitteeKind>(
            r#"
            INSERT INTO committee_kinds (name) VALUES ($1)
            RETURNING id, name, active, deleted_at, created_at, updated_at
            "#,
        )
        .bind(name)
        .fetch_one(db)
        .await
    }

    pub async fn update(
        db: &PgPool,
        id: Uuid,
        name: Option<String>,
        active: Option<bool>,
    ) -> Result<Option<CommitteeKind>, sqlx::Error> {
        sqlx::query_as::<_, CommitteeKind>(
            r#"
            UPDATE committee_kinds
               SET name   = COALESCE($2, name),
                   active = COALESCE($3, active)
             WHERE id = $1 AND deleted_at IS NULL
            RETURNING id, name, active, deleted_at, created_at, updated_at
            "#,
        )
        .bind(id)
        .bind(name)
        .bind(active)
        .fetch_optional(db)
        .await
    }

    pub async fn soft_delete(db: &PgPool, id: Uuid) -> Result<Option<Uuid>, sqlx::Error> {
        sqlx::query_scalar(
            "UPDATE committee_kinds SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL RETURNING id",
        )
        .bind(id)
        .fetch_optional(db)
        .await
    }

    pub async fn in_use(db: &PgPool, id: Uuid) -> Result<i64, sqlx::Error> {
        sqlx::query_scalar(
            "SELECT COUNT(*) FROM committees WHERE kind_id = $1 AND deleted_at IS NULL",
        )
        .bind(id)
        .fetch_one(db)
        .await
    }
}