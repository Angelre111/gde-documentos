use sqlx::{FromRow, PgPool};

use crate::models::dashboard::{
    CommitteeCounters, DocumentCounters, IntakeCounters, LoanCounters,
};

#[derive(FromRow)]
struct DocumentCountersRow {
    total: i64,
    pending_archive: i64,
    archived: i64,
    missing: i64,
    retired: i64,
    loaned: i64,
    no_exit: i64,
}

#[derive(FromRow)]
struct LoanCountersRow {
    active: i64,
    overdue: i64,
    due_in_7_days: i64,
}

#[derive(FromRow)]
struct IntakeCountersRow {
    received: i64,
    in_progress: i64,
    overdue: i64,
}

#[derive(FromRow)]
struct CommitteeCountersRow {
    active: i64,
    inactive: i64,
}

pub struct DashboardRepository;

impl DashboardRepository {
    pub async fn documents(db: &PgPool) -> Result<DocumentCounters, sqlx::Error> {
        let r = sqlx::query_as::<_, DocumentCountersRow>(
            r#"
            SELECT
                COUNT(*) FILTER (WHERE deleted_at IS NULL)                                                AS total,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'pending_archive')                 AS pending_archive,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'archived')                        AS archived,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'missing')                         AS missing,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'retired')                         AS retired,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND confidentiality = 'no_exit')                AS no_exit,
                COUNT(*) FILTER (WHERE deleted_at IS NULL
                                   AND id IN (SELECT document_id FROM loans WHERE status = 'active'))    AS loaned
            FROM documents
            "#,
        )
        .fetch_one(db)
        .await?;

        Ok(DocumentCounters {
            total: r.total,
            pending_archive: r.pending_archive,
            archived: r.archived,
            missing: r.missing,
            retired: r.retired,
            loaned: r.loaned,
            no_exit: r.no_exit,
        })
    }

    pub async fn loans(db: &PgPool) -> Result<LoanCounters, sqlx::Error> {
        let r = sqlx::query_as::<_, LoanCountersRow>(
            r#"
            SELECT
                COUNT(*) FILTER (WHERE status = 'active')                                                 AS active,
                COUNT(*) FILTER (WHERE status = 'active' AND due_at < now())                              AS overdue,
                COUNT(*) FILTER (WHERE status = 'active'
                                   AND due_at >= now()
                                   AND due_at < now() + interval '7 days')                                AS due_in_7_days
            FROM loans
            "#,
        )
        .fetch_one(db)
        .await?;

        Ok(LoanCounters {
            active: r.active,
            overdue: r.overdue,
            due_in_7_days: r.due_in_7_days,
        })
    }

    pub async fn intake(db: &PgPool) -> Result<IntakeCounters, sqlx::Error> {
        let r = sqlx::query_as::<_, IntakeCountersRow>(
            r#"
            SELECT
                COUNT(*) FILTER (WHERE status = 'received')                                               AS received,
                COUNT(*) FILTER (WHERE status = 'in_progress')                                            AS in_progress,
                COUNT(*) FILTER (WHERE status IN ('received', 'in_progress')
                                   AND due_at IS NOT NULL
                                   AND due_at < now())                                                    AS overdue
            FROM intake_items
            "#,
        )
        .fetch_one(db)
        .await?;

        Ok(IntakeCounters {
            received: r.received,
            in_progress: r.in_progress,
            overdue: r.overdue,
        })
    }

    pub async fn committees(db: &PgPool) -> Result<CommitteeCounters, sqlx::Error> {
        let r = sqlx::query_as::<_, CommitteeCountersRow>(
            r#"
            SELECT
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'active')                          AS active,
                COUNT(*) FILTER (WHERE deleted_at IS NULL AND status = 'inactive')                        AS inactive
            FROM committees
            "#,
        )
        .fetch_one(db)
        .await?;

        Ok(CommitteeCounters {
            active: r.active,
            inactive: r.inactive,
        })
    }
}