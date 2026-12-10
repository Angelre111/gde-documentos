import { api } from '@/lib/api-client';
import type { CreateVersionInput, DocumentVersion } from '@/types/document-version';

export const documentVersionsApi = {
    list: (documentId: string) =>
        api.get<DocumentVersion[]>(`/api/v1/documents/${documentId}/versions`),

    get: (documentId: string, versionNumber: number) =>
        api.get<DocumentVersion>(
            `/api/v1/documents/${documentId}/versions/${versionNumber}`,
        ),

    create: (documentId: string, input: CreateVersionInput) =>
        api.post<DocumentVersion>(
            `/api/v1/documents/${documentId}/versions`,
            input,
        ),
};
