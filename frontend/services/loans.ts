import { api } from '@/lib/api-client';
import type { Loan, CreateLoanInput, LoanListFilters } from '@/types/loan';

function toQuery(f: LoanListFilters): string {
    const p = new URLSearchParams();
    if (f.status) p.set('status', f.status);
    if (f.overdue) p.set('overdue', 'true');
    if (f.borrower_id) p.set('borrower_id', f.borrower_id);
    if (f.document_id) p.set('document_id', f.document_id);
    const s = p.toString();
    return s ? `?${s}` : '';
}

export const loansService = {
    list: (f: LoanListFilters = {}) =>
        api.get<Loan[]>(`/api/v1/loans${toQuery(f)}`),

    create: (input: CreateLoanInput) =>
        api.post<Loan>('/api/v1/loans', input),

    returnLoan: (id: string, notes?: string) =>
        api.post<Loan>(`/api/v1/loans/${id}/return`, { notes: notes ?? null }),

    cancel: (id: string, reason: string) =>
        api.post<Loan>(`/api/v1/loans/${id}/cancel`, { reason }),
};