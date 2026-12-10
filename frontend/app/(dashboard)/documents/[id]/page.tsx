'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, ApiClientError } from '@/lib/api-client';
import { catalogsApi, type Location } from '@/services/catalogs';
import type { Document, UpdateDocumentInput } from '@/types/document';
import { LoanSection } from './loan-section';
import { VersionsSection } from './versions-section';
import { AttachmentsSection } from './attachments-section';

export default function DocumentDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const [doc, setDoc] = useState<Document | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [edit, setEdit] = useState<UpdateDocumentInput>({});
    const [saving, setSaving] = useState(false);
    const [locations, setLocations] = useState<Location[]>([]);
    const [pendingAction, setPendingAction] = useState<'archive' | 'reactivate' | null>(null);
    const [selectedLocationId, setSelectedLocationId] = useState('');

    const load = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const r = await api.get<{ data: Document }>(
                `/api/v1/documents/${params.id}`
            );
            setDoc(r.data);
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        } finally {
            setLoading(false);
        }
    }, [params.id]);

    useEffect(() => {
        load();
    }, [load]);

    useEffect(() => {
        catalogsApi
            .locations()
            .then((r) => setLocations(r.data))
            .catch(() => { });
    }, []);

    async function save() {
        setSaving(true);
        setError(null);
        try {
            const r = await api.patch<{ data: Document }>(
                `/api/v1/documents/${params.id}`,
                edit
            );
            setDoc(r.data);
            setEdit({});
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        } finally {
            setSaving(false);
        }
    }

    async function transition(
        action: 'archive' | 'missing' | 'retire' | 'reactivate'
    ) {
        setError(null);
        if (action === 'archive' || action === 'reactivate') {
            setSelectedLocationId(doc?.location_id ?? '');
            setPendingAction(action);
            return;
        }
        try {
            await api.post(`/api/v1/documents/${params.id}/${action}`);
            load();
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        }
    }

    async function confirmLocationTransition(e: React.FormEvent) {
        e.preventDefault();
        if (!pendingAction || !selectedLocationId) return;
        setError(null);
        try {
            await api.post(`/api/v1/documents/${params.id}/${pendingAction}`, {
                location_id: selectedLocationId,
            });
            setPendingAction(null);
            setSelectedLocationId('');
            load();
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        }
    }

    async function destroy() {
        if (!window.confirm('¿Eliminar este documento?')) return;
        try {
            await api.delete(`/api/v1/documents/${params.id}`);
            router.push('/documents');
            router.refresh();
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        }
    }

    if (loading) {
        return (
            <div className="p-8 max-w-4xl w-full mx-auto">
                <p className="font-mono text-[12px] text-[#919191]">Cargando...</p>
            </div>
        );
    }

    if (error && !doc) {
        return (
            <div className="p-8 max-w-4xl w-full mx-auto">
                <div
                    role="alert"
                    className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                >
                    {error}
                </div>
            </div>
        );
    }

    if (!doc) {
        return (
            <div className="p-8 max-w-4xl w-full mx-auto">
                <p className="text-[14px] text-[#C6C6C6]">Documento no encontrado</p>
            </div>
        );
    }

    return (
        <section className="flex-1 flex flex-col">
            {/* Barra superior fija con Glassmorphism Acromático */}
            <header className="sticky top-0 z-20 glass-surface border-b border-[#474747] px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        href="/documents"
                        className="shrink-0 rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-3 py-1.5 text-[12px] font-medium text-[#C6C6C6] hover:text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                    >
                        ← Volver
                    </Link>
                    <h1 className="text-[20px] font-semibold tracking-tight text-[#FFFFFF] truncate">
                        {doc.title}
                    </h1>
                </div>
                <code className="shrink-0 rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-1 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                    {doc.code ?? '—'}
                </code>
            </header>

            {/* Contenido principal */}
            <div className="p-8 max-w-4xl w-full mx-auto flex flex-col gap-6">
                {/* Ficha resumen y acciones de transición */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-6 flex flex-col gap-5">
                    <div className="flex flex-wrap items-center gap-2 text-[12px]">
                        <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-1 font-medium text-[#E2E2E2]">
                            Estado: {doc.display_status}
                        </span>
                        <span className="rounded-[4px] bg-[#0E0E0E] border border-[#474747] px-2.5 py-1 font-mono text-[#C6C6C6]">
                            Confidencialidad: {doc.confidentiality}
                        </span>
                    </div>

                    {doc.notes && (
                        <p className="text-[14px] text-[#C6C6C6] leading-relaxed">
                            {doc.notes}
                        </p>
                    )}

                    {/* Barra de acciones de estado */}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#474747]">
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={() => transition('archive')}
                                className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3.5 py-2 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                            >
                                Archivar
                            </button>
                            <button
                                type="button"
                                onClick={() => transition('missing')}
                                className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3.5 py-2 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                            >
                                Marcar faltante
                            </button>
                            <button
                                type="button"
                                onClick={() => transition('retire')}
                                className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3.5 py-2 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                            >
                                Retirar
                            </button>
                            <button
                                type="button"
                                onClick={() => transition('reactivate')}
                                className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3.5 py-2 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                            >
                                Reactivar
                            </button>
                        </div>

                        <button
                            type="button"
                            onClick={destroy}
                            className="rounded-[8px] bg-[#93000A]/60 border border-[#FFB4AB]/50 px-3.5 py-2 min-h-[36px] text-[13px] font-medium text-[#FFDAD6] hover:bg-[#93000A] transition-colors duration-150"
                        >
                            Eliminar
                        </button>
                    </div>

                    {pendingAction && (
                        <form
                            onSubmit={confirmLocationTransition}
                            className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#474747]"
                        >
                            <label className="flex items-center gap-2 text-[13px] text-[#E2E2E2]">
                                <span>
                                    Ubicación para {pendingAction === 'archive' ? 'archivar' : 'reactivar'}:
                                </span>
                                <select
                                    value={selectedLocationId}
                                    onChange={(e) => setSelectedLocationId(e.target.value)}
                                    required
                                    className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3 py-2 min-h-[36px] text-[13px] text-[#E2E2E2] focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                                >
                                    <option value="">Seleccionar ubicación…</option>
                                    {locations.map((loc) => (
                                        <option key={loc.id} value={loc.id}>
                                            {loc.code ? `${loc.code} — ${loc.name}` : loc.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <button
                                type="submit"
                                disabled={!selectedLocationId}
                                className="rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-3.5 py-2 min-h-[36px] text-[13px] font-semibold hover:bg-[#D4D4D4] disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-150"
                            >
                                Confirmar
                            </button>
                            <button
                                type="button"
                                onClick={() => setPendingAction(null)}
                                className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3.5 py-2 min-h-[36px] text-[13px] font-medium text-[#C6C6C6] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                            >
                                Cancelar
                            </button>
                        </form>
                    )}
                </div>

                {/* Formulario de edición de metadatos */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-6 flex flex-col gap-5">
                    <h2 className="text-[16px] font-semibold text-[#FFFFFF]">
                        Editar metadatos
                    </h2>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Título
                            </span>
                            <input
                                placeholder={doc.title}
                                value={edit.title ?? ''}
                                onChange={(e) =>
                                    setEdit({ ...edit, title: e.target.value || undefined })
                                }
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Período
                            </span>
                            <input
                                placeholder={doc.period ?? ''}
                                value={edit.period ?? ''}
                                onChange={(e) => setEdit({ ...edit, period: e.target.value })}
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] font-mono text-[13px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>
                    </div>

                    <label className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-[#E2E2E2]">
                            Notas
                        </span>
                        <textarea
                            placeholder={doc.notes ?? ''}
                            value={edit.notes ?? ''}
                            onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
                            rows={3}
                            className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-3 text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        />
                    </label>

                    {error && (
                        <div
                            role="alert"
                            className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                        >
                            {error}
                        </div>
                    )}

                    <div className="flex justify-end pt-2 border-t border-[#474747]">
                        <button
                            type="button"
                            onClick={save}
                            disabled={saving || Object.keys(edit).length === 0}
                            className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-6 py-2.5 min-h-[44px] text-[14px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                        >
                            {saving ? 'Guardando...' : 'Guardar cambios'}
                        </button>
                    </div>
                </div>

                {/* Sección de préstamos del documento */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-6">
                    <LoanSection
                        documentId={doc.id}
                        confidentiality={doc.confidentiality}
                        onChange={load}
                    />
                </div>
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-6">
                    <VersionsSection
                        documentId={doc.id}
                        currentTitle={doc.title}
                        currentBodyMd={doc.body_md}
                        onChange={load}
                    />
                </div>
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-6">
                    <AttachmentsSection documentId={doc.id} />
                </div>
            </div>
        </section>
    );
}