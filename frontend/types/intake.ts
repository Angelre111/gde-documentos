export type IntakeStatus = 'received' | 'in_progress' | 'closed' | 'discarded';

export interface IntakeItem {
    id: string;
    description: string;
    delivered_by_person_id: string | null;
    delivered_by_name: string | null;
    delivered_by_text: string | null;
    received_at: string;
    due_at: string | null;
    status: IntakeStatus;
    target_document_type_id: string | null;
    target_document_type_name: string | null;
    linked_document_id: string | null;
    linked_document_code: string | null;
    resolution_note: string | null;
    closed_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface CreateIntakeInput {
    description: string;
    delivered_by_person_id?: string | null;
    delivered_by_text?: string | null;
    due_at?: string | null;
    target_document_type_id?: string | null;
}

export interface CloseIntakeInput {
    linked_document_id?: string | null;
    resolution_note?: string | null;
}

export interface DiscardIntakeInput {
    resolution_note: string;
}

export interface IntakeListFilters {
    status?: IntakeStatus;
    q?: string;
}