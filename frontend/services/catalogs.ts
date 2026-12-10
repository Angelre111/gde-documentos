import { api } from '@/lib/api-client';

export interface DocumentType {
    id: string; name: string; description: string | null;
    sort_order: number; active: boolean;
}
export interface Location {
    id: string; name: string; code: string | null;
    parent_id: string | null; active: boolean;
}
export interface Person {
    id: string; full_name: string; role: string | null;
    email: string | null; phone: string | null; active: boolean;
}

export const catalogsApi = {
    documentTypes: () => api.get<{ data: DocumentType[] }>('/api/v1/catalogs/document-types'),
    locations: () => api.get<{ data: Location[] }>('/api/v1/catalogs/locations'),
    people: () => api.get<{ data: Person[] }>('/api/v1/catalogs/people'),
};