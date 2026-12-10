export class ApiClientError extends Error {
    constructor(public status: number, public code: string, message: string) {
        super(message);
        this.name = 'ApiClientError';
    }
}

type ErrorBody = { error: { code: string; message: string } };

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(path, {
        ...init,
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...(init?.headers ?? {}),
        },
    });

    if (res.status === 204) return undefined as T;

    const body = await res.json().catch(() => null);

    if (!res.ok) {
        const err = body as ErrorBody | null;
        throw new ApiClientError(
            res.status,
            err?.error?.code ?? 'UNKNOWN',
            err?.error?.message ?? res.statusText,
        );
    }

    return body as T;
}

export const api = {
    get: <T>(path: string) => request<T>(path),
    post: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined }),
    patch: <T>(path: string, body?: unknown) =>
        request<T>(path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};