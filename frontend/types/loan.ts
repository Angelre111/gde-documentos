export type LoanStatus = 'active' | 'returned' | 'cancelled';
export type LoanDisplayStatus = LoanStatus | 'overdue';

export interface Loan {
    id: string;
    document_id: string;
    document_code: string | null;
    document_title: string | null;
    borrower_person_id: string;
    borrower_name: string | null;
    loaned_at: string;
    due_at: string;
    returned_at: string | null;
    status: LoanStatus;
    display_status: LoanDisplayStatus;
    authorization_note: string | null;
    notes: string | null;
    created_by: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateLoanInput {
    document_id: string;
    borrower_person_id: string;
    due_at: string; // ISO 8601
    authorization_note?: string | null;
    notes?: string | null;
}

export interface LoanListFilters {
    status?: LoanStatus;
    overdue?: boolean;
    borrower_id?: string;
    document_id?: string;
}