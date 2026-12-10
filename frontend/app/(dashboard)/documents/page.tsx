'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, ApiClientError } from '@/lib/api-client';
import { catalogsApi, type DocumentType, type Location } from '@/services/catalogs';
import type {
    Document,
    DocumentListResponse,
    DocumentStatus,
} from '@/types/document';

const STATUSES: DocumentStatus[] = [
    'pending_archive',
    'archived',
    'missing',
    'retired',
];

export default function DocumentsPage() {
    const [docs, setDocs] = useState<Document[]>([]);
    const [total, setTotal] = useState(0);
    const [q, setQ] = useState('');
    const [status, setStatus] = useState<'' | DocumentStatus>('');
    const [documentTypeId, setDocumentTypeId] = useState('');
    const [locationId, setLocationId] = useState('');
    const [period, setPeriod] = useState('');
    const [docTypes, setDocTypes] = useState<DocumentType[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const params = new URLSearchParams();
            if (q.trim()) params.set('q', q.trim());
            if (status) params.set('status', status);
            if (documentTypeId) params.set('document_type_id', documentTypeId);
            if (locationId) params.set('location_id', locationId);
            if (period.trim()) params.set('period', period.trim());
            params.set('page', String(page));
            params.set('per_page', '25');
            const r = await api.get<DocumentListResponse>(
                `/api/v1/documents?${params}`
            );
            setDocs(r.data);
            setTotal(r.meta.total);
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        } finally {
            setLoading(false);
        }
    }, [q, status, documentTypeId, locationId, period, page]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        catalogsApi.documentTypes().then((r) => setDocTypes(r.data)).catch(() => { });
        catalogsApi.locations().then((r) => setLocations(r.data)).catch(() => { });
    }, []);

    return (
        <section className="flex-1 flex flex-col">
            {/* Barra superior fija con Glassmorphism Acromático */}
            <header className="sticky top-0 z-20 glass-surface border-b border-[#474747] px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <h1 className="text-[24px] font-semibold tracking-tight text-[#FFFFFF]">
                        Documentos
                    </h1>
                    <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                        {total}
                    </span>
                </div>

                {/* Botón CTA principal con Shimmer / Destello Metálico */}
                <Link
                    href="/documents/new"
                    className="btn-shimmer shrink-0 inline-flex items-center justify-center gap-2 rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2.5 min-h-[40px] text-[14px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                >
                    <span>+ Nuevo</span>
                </Link>
            </header>

            {/* Contenido principal */}
            <div className="p-8 max-w-5xl w-full mx-auto flex flex-col gap-6">
                {/* Barra de búsqueda y filtro por estado */}
                <div className="flex flex-wrap items-center gap-3">
                    <input
                        type="search"
                        placeholder="Buscar por título, código o notas"
                        value={q}
                        onChange={(e) => {
                            setQ(e.target.value);
                            setPage(1);
                        }}
                        className="flex-1 min-w-[240px] rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />

                    <select
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value as DocumentStatus | '');
                            setPage(1);
                        }}
                        className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    >
                        <option value="">Todos los estados</option>
                        {STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {s}
                            </option>
                        ))}
                    </select>

                    <select
                        value={documentTypeId}
                        onChange={(e) => {
                            setDocumentTypeId(e.target.value);
                            setPage(1);
                        }}
                        className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    >
                        <option value="">Todos los tipos</option>
                        {docTypes.map((dt) => (
                            <option key={dt.id} value={dt.id}>
                                {dt.name}
                            </option>
                        ))}
                    </select>

                    <select
                        value={locationId}
                        onChange={(e) => {
                            setLocationId(e.target.value);
                            setPage(1);
                        }}
                        className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    >
                        <option value="">Todas las ubicaciones</option>
                        {locations.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                                {loc.code ? `${loc.code} — ${loc.name}` : loc.name}
                            </option>
                        ))}
                    </select>

                    <input
                        type="text"
                        placeholder="Período (ej. 2026)"
                        value={period}
                        onChange={(e) => {
                            setPeriod(e.target.value);
                            setPage(1);
                        }}
                        className="w-[160px] rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </div>

                {/* Estado de error */}
                {error && (
                    <div
                        role="alert"
                        className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                    >
                        {error}
                    </div>
                )}

                {/* Estado de carga */}
                {loading && (
                    <p className="font-mono text-[12px] text-[#919191]">Cargando...</p>
                )}

                {/* Tabla de documentos */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] overflow-hidden">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-[#474747] bg-[#0E0E0E]">
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Código
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Título
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Estado
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Período
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#474747]">
                            {docs.map((d) => (
                                <tr
                                    key={d.id}
                                    className="transition-colors duration-150 hover:bg-[#2A2A2A]"
                                >
                                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#919191] tabular-nums">
                                        {d.code ?? '—'}
                                    </td>
                                    <td className="px-5 py-3.5 text-[14px] font-medium text-[#FFFFFF]">
                                        <Link
                                            href={`/documents/${d.id}`}
                                            className="hover:underline underline-offset-4"
                                        >
                                            {d.title}
                                        </Link>
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <span className="inline-flex items-center rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-0.5 text-[12px] font-medium text-[#C6C6C6]">
                                            {d.display_status}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                        {d.period ?? '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>

                {/* Paginación */}
                <div className="flex items-center justify-between pt-2">
                    <span className="font-mono text-[12px] text-[#919191] tabular-nums">
                        Página {page}
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={page === 1 || loading}
                            onClick={() => setPage((p) => p - 1)}
                            className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] transition-colors duration-150 hover:bg-[#2A2A2A] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Anterior
                        </button>
                        <button
                            type="button"
                            disabled={docs.length < 25 || loading}
                            onClick={() => setPage((p) => p + 1)}
                            className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] transition-colors duration-150 hover:bg-[#2A2A2A] disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Siguiente
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}