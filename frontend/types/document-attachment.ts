export interface DocumentAttachment {
    id: string;
    document_id: string;
    file_name: string;
    mime_type: string;
    size_bytes: number;
    checksum_sha256: string | null;
    created_at: string;
}