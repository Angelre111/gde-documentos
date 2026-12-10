export type CommitteeStatus = 'active' | 'inactive';

export interface CommitteeKind {
    id: string;
    name: string;
    active: boolean;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface CommitteeMember {
    committee_id: string;
    person_id: string;
    person_name: string | null;
    role: string | null;
    joined_at: string | null;
}

export interface Committee {
    id: string;
    kind_id: string;
    kind_name: string | null;
    name: string;
    period: string;
    coordinator_id: string | null;
    coordinator_name: string | null;
    status: CommitteeStatus;
    start_date: string | null;
    end_date: string | null;
    notes: string | null;
    member_count: number;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateCommitteeInput {
    kind_id: string;
    name: string;
    period: string;
    coordinator_id?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    notes?: string | null;
}

export interface UpdateCommitteeInput {
    kind_id?: string;
    name?: string;
    period?: string;
    coordinator_id?: string | null;
    start_date?: string | null;
    end_date?: string | null;
    notes?: string | null;
}

export interface CommitteeListFilters {
    kind_id?: string;
    status?: CommitteeStatus;
    period?: string;
    q?: string;
    include_deleted?: boolean;
}

export interface AddMemberInput {
    person_id: string;
    role?: string | null;
    joined_at?: string | null;
}