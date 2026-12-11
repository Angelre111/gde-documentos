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

// Inputs
export interface CreateDocumentTypeInput {
    name: string;
    description?: string | null;
    sort_order?: number;
}
export interface UpdateDocumentTypeInput {
    name?: string;
    description?: string | null;
    sort_order?: number;
}

export interface CreateLocationInput {
    name: string;
    code?: string | null;
    parent_id?: string | null;
}
export interface UpdateLocationInput {
    name?: string;
    code?: string | null;
    parent_id?: string | null;
}

export interface CreatePersonInput {
    full_name: string;
    email?: string | null;
    phone?: string | null;
    role?: string | null;
}
export interface UpdatePersonInput {
    full_name?: string;
    email?: string | null;
    phone?: string | null;
    role?: string | null;
}

interface ListOpts {
    q?: string;
    include_inactive?: boolean;
}

function toQuery(o?: ListOpts): string {
    if (!o) return '';
    const p = new URLSearchParams();
    if (o.q) p.set('q', o.q);
    if (o.include_inactive) p.set('include_inactive', 'true');
    const s = p.toString();
    return s ? `?${s}` : '';
}

export const catalogsApi = {
    // ---------- listados ----------
    documentTypes: (opts?: ListOpts) =>
        api.get<{ data: DocumentType[] }>(`/api/v1/catalogs/document-types${toQuery(opts)}`),

    locations: (opts?: ListOpts) =>
        api.get<{ data: Location[] }>(`/api/v1/catalogs/locations${toQuery(opts)}`),

    people: (opts?: ListOpts) =>
        api.get<{ data: Person[] }>(`/api/v1/catalogs/people${toQuery(opts)}`),

    // ---------- document-types CRUD ----------
    createDocumentType: (input: CreateDocumentTypeInput) =>
        api.post<DocumentType>('/api/v1/catalogs/document-types', input),
    updateDocumentType: (id: string, input: UpdateDocumentTypeInput) =>
        api.patch<DocumentType>(`/api/v1/catalogs/document-types/${id}`, input),
    removeDocumentType: (id: string) =>
        api.delete<void>(`/api/v1/catalogs/document-types/${id}`),

    // ---------- locations CRUD ----------
    createLocation: (input: CreateLocationInput) =>
        api.post<Location>('/api/v1/catalogs/locations', input),
    updateLocation: (id: string, input: UpdateLocationInput) =>
        api.patch<Location>(`/api/v1/catalogs/locations/${id}`, input),
    removeLocation: (id: string) =>
        api.delete<void>(`/api/v1/catalogs/locations/${id}`),

    // ---------- people CRUD ----------
    createPerson: (input: CreatePersonInput) =>
        api.post<Person>('/api/v1/catalogs/people', input),
    updatePerson: (id: string, input: UpdatePersonInput) =>
        api.patch<Person>(`/api/v1/catalogs/people/${id}`, input),
    removePerson: (id: string) =>
        api.delete<void>(`/api/v1/catalogs/people/${id}`),
};