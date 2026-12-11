export interface DocumentType {
    id: string;
    name: string;
    description: string | null;
    sort_order: number;
    active: boolean;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Location {
    id: string;
    name: string;
    description: string | null;
    active: boolean;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

export interface Person {
    id: string;
    full_name: string;
    email: string | null;
    phone: string | null;
    role: string | null;
    active: boolean;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
}

// Inputs (solo lo que se puede mandar)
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
    description?: string | null;
}
export interface UpdateLocationInput {
    name?: string;
    description?: string | null;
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