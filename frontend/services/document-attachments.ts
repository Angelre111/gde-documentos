import { api } from '@/lib/api-client';
import type { DocumentAttachment } from '@/types/document-attachment';

export const documentAttachmentsApi = {
    list: (documentId: string) =>
        api.get<DocumentAttachment[]>(`/api/v1/documents/${documentId}/attachments`),

    // Upload usa fetch directo porque FormData no debe pasar por JSON.stringify
    upload: async (documentId: string, file: File): Promise<DocumentAttachment> => {
        const form = new FormData();
        form.append('file', file);
        const res = await fetch(`/api/v1/documents/${documentId}/attachments`, {
            method: 'POST',
            body: form,
            credentials: 'include',
        });
        if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.message ?? `Upload failed (${res.status})`);
        }
        return res.json();
    },

    downloadUrl: (attachmentId: string) =>
        `/api/v1/attachments/${attachmentId}/download`,

    remove: (attachmentId: string) =>
        api.delete<void>(`/api/v1/attachments/${attachmentId}`),
};