export interface DocumentVersion {
    id: string;
    document_id: string;
    version_number: number;
    title: string;
    body_md: string | null;
    change_summary: string | null;
    created_by: string | null;
    created_by_email: string | null;
    created_at: string;
}

export interface CreateVersionInput {
    title: string;
    body_md?: string | null;
    change_summary?: string | null;
}
