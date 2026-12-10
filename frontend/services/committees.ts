import { api } from '@/lib/api-client';
import type {
    AddMemberInput, Committee, CommitteeKind, CommitteeListFilters,
    CommitteeMember, CreateCommitteeInput, UpdateCommitteeInput,
} from '@/types/committee';

function toQuery(f: CommitteeListFilters): string {
    const p = new URLSearchParams();
    if (f.kind_id) p.set('kind_id', f.kind_id);
    if (f.status) p.set('status', f.status);
    if (f.period) p.set('period', f.period);
    if (f.q) p.set('q', f.q);
    if (f.include_deleted) p.set('include_deleted', 'true');
    const s = p.toString();
    return s ? `?${s}` : '';
}

export const committeesApi = {
    list: (f: CommitteeListFilters = {}) =>
        api.get<Committee[]>(`/api/v1/committees${toQuery(f)}`),
    get: (id: string) =>
        api.get<Committee>(`/api/v1/committees/${id}`),
    create: (input: CreateCommitteeInput) =>
        api.post<Committee>('/api/v1/committees', input),
    update: (id: string, input: UpdateCommitteeInput) =>
        api.patch<Committee>(`/api/v1/committees/${id}`, input),
    remove: (id: string) =>
        api.delete<void>(`/api/v1/committees/${id}`),
    activate: (id: string) =>
        api.post<Committee>(`/api/v1/committees/${id}/activate`, {}),
    deactivate: (id: string) =>
        api.post<Committee>(`/api/v1/committees/${id}/deactivate`, {}),

    listMembers: (id: string) =>
        api.get<CommitteeMember[]>(`/api/v1/committees/${id}/members`),
    addMember: (id: string, input: AddMemberInput) =>
        api.post<CommitteeMember[]>(`/api/v1/committees/${id}/members`, input),
    removeMember: (id: string, personId: string) =>
        api.delete<void>(`/api/v1/committees/${id}/members/${personId}`),
};

export const committeeKindsApi = {
    list: (opts: { q?: string; include_inactive?: boolean } = {}) => {
        const p = new URLSearchParams();
        if (opts.q) p.set('q', opts.q);
        if (opts.include_inactive) p.set('include_inactive', 'true');
        const s = p.toString();
        return api.get<CommitteeKind[]>(`/api/v1/catalogs/committee-kinds${s ? `?${s}` : ''}`);
    },
    create: (name: string) =>
        api.post<CommitteeKind>('/api/v1/catalogs/committee-kinds', { name }),
    update: (id: string, input: { name?: string; active?: boolean }) =>
        api.patch<CommitteeKind>(`/api/v1/catalogs/committee-kinds/${id}`, input),
    remove: (id: string) =>
        api.delete<void>(`/api/v1/catalogs/committee-kinds/${id}`),
};