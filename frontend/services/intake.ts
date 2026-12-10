import { api } from '@/lib/api-client';
import type {
    CloseIntakeInput, CreateIntakeInput, DiscardIntakeInput,
    IntakeItem, IntakeListFilters,
} from '@/types/intake';

function toQuery(f: IntakeListFilters): string {
    const p = new URLSearchParams();
    if (f.status) p.set('status', f.status);
    if (f.q && f.q.trim()) p.set('q', f.q.trim());
    const s = p.toString();
    return s ? `?${s}` : '';
}

export const intakeApi = {
    list: (f: IntakeListFilters = {}) =>
        api.get<IntakeItem[]>(`/api/v1/intake${toQuery(f)}`),

    create: (input: CreateIntakeInput) =>
        api.post<IntakeItem>('/api/v1/intake', input),

    update: (id: string, input: { status?: 'in_progress'; description?: string }) =>
        api.patch<IntakeItem>(`/api/v1/intake/${id}`, input),

    close: (id: string, input: CloseIntakeInput) =>
        api.post<IntakeItem>(`/api/v1/intake/${id}/close`, input),

    discard: (id: string, input: DiscardIntakeInput) =>
        api.post<IntakeItem>(`/api/v1/intake/${id}/discard`, input),
};