export interface DocumentCounters {
    total: number;
    pending_archive: number;
    archived: number;
    missing: number;
    retired: number;
    loaned: number;
    no_exit: number;
}

export interface LoanCounters {
    active: number;
    overdue: number;
    due_in_7_days: number;
}

export interface IntakeCounters {
    received: number;
    in_progress: number;
    overdue: number;
}

export interface CommitteeCounters {
    active: number;
    inactive: number;
}

export interface DashboardSummary {
    documents: DocumentCounters;
    loans: LoanCounters;
    intake: IntakeCounters;
    committees: CommitteeCounters;
}