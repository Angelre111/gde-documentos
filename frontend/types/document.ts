export type DocumentStatus = 'pending_archive' | 'archived' | 'missing' | 'retired';
export type DisplayStatus = DocumentStatus | 'loaned';
export type ConfidentialityLevel = 'internal' | 'direction_only' | 'no_exit';

export interface Document {
    id: string;
    code: string | null;
    title: string;
    document_type_id: string;
    committee_id: string | null;
    period: string | null;
    document_date: string | null;
    author_person_id: string | null;
    responsible_person_id: string | null;
    location_id: string | null;
    confidentiality: ConfidentialityLevel;
    status: DocumentStatus;
    display_status: DisplayStatus;
    has_active_loan: boolean;
    active_loan_id: string | null;
    current_version: number;
    body_md: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

export interface PaginationMeta {
    page: number;
    per_page: number;
    total: number;
}

export interface DocumentListResponse {
    data: Document[];
    meta: PaginationMeta;
}

export interface CreateDocumentInput {
    title: string;
    document_type_id: string;
    committee_id?: string | null;
    period?: string | null;
    document_date?: string | null;
    author_person_id?: string | null;
    responsible_person_id?: string | null;
    location_id?: string | null;
    confidentiality?: ConfidentialityLevel;
    body_md?: string | null;
    notes?: string | null;
    code?: string | null;
}

export interface UpdateDocumentInput {
    title?: string;
    document_type_id?: string;
    committee_id?: string | null;
    period?: string | null;
    document_date?: string | null;
    author_person_id?: string | null;
    responsible_person_id?: string | null;
    location_id?: string | null;
    confidentiality?: ConfidentialityLevel;
    notes?: string | null;
}