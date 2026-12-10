use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
pub struct DocumentCounters {
    pub total: i64,
    pub pending_archive: i64,
    pub archived: i64,
    pub missing: i64,
    pub retired: i64,
    pub loaned: i64,
    pub no_exit: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct LoanCounters {
    pub active: i64,
    pub overdue: i64,
    pub due_in_7_days: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct IntakeCounters {
    pub received: i64,
    pub in_progress: i64,
    pub overdue: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct CommitteeCounters {
    pub active: i64,
    pub inactive: i64,
}

#[derive(Debug, Clone, Serialize)]
pub struct DashboardSummary {
    pub documents: DocumentCounters,
    pub loans: LoanCounters,
    pub intake: IntakeCounters,
    pub committees: CommitteeCounters,
}