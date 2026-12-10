'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, ApiClientError } from '@/lib/api-client';
import {
    catalogsApi,
    DocumentType,
    Location,
    Person,
} from '@/services/catalogs';
import type {
    ConfidentialityLevel,
    CreateDocumentInput,
    Document,
} from '@/types/document';

const CONFIDENTIALITIES: ConfidentialityLevel[] = [
    'internal',
    'direction_only',
    'no_exit',
];

export default function NewDocumentPage() {
    const router = useRouter();

    const [types, setTypes] = useState<DocumentType[]>([]);
    const [locations, setLocations] = useState<Location[]>([]);
    const [people, setPeople] = useState<Person[]>([]);

    const [title, setTitle] = useState('');
    const [documentTypeId, setDocumentTypeId] = useState('');
    const [locationId, setLocationId] = useState('');
    const [authorId, setAuthorId] = useState('');
    const [period, setPeriod] = useState('');
    const [documentDate, setDocumentDate] = useState('');
    const [notes, setNotes] = useState('');
    const [confidentiality, setConfidentiality] =
        useState<ConfidentialityLevel>('internal');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Cápsula deslizante para Confidencialidad
    const confRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [pillStyle, setPillStyle] = useState({ left: 4, width: 0 });
    const activeConfIndex = Math.max(
        0,
        CONFIDENTIALITIES.indexOf(confidentiality)
    );

    useEffect(() => {
        const activeEl = confRefs.current[activeConfIndex];
        if (activeEl) {
            setPillStyle({
                left: activeEl.offsetLeft,
                width: activeEl.offsetWidth,
            });
        }
    }, [activeConfIndex]);

    useEffect(() => {
        (async () => {
            try {
                const [t, l, p] = await Promise.all([
                    catalogsApi.documentTypes(),
                    catalogsApi.locations(),
                    catalogsApi.people(),
                ]);
                setTypes(t.data);
                setLocations(l.data);
                setPeople(p.data);
                if (t.data[0]) setDocumentTypeId(t.data[0].id);
            } catch (err) {
                if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
                else setError('Error cargando catálogos');
            }
        })();
    }, []);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);
        const payload: CreateDocumentInput = {
            title: title.trim(),
            document_type_id: documentTypeId,
            location_id: locationId || null,
            author_person_id: authorId || null,
            period: period.trim() || null,
            document_date: documentDate || null,
            notes: notes.trim() || null,
            confidentiality,
        };
        try {
            const r = await api.post<{ data: Document }>(
                '/api/v1/documents',
                payload
            );
            router.push(`/documents/${r.data.id}`);
            router.refresh();
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        } finally {
            setLoading(false);
        }
    }

    return (
        <section className="flex-1 flex flex-col">
            {/* Barra superior fija con Glassmorphism Acromático */}
            <header className="sticky top-0 z-20 glass-surface border-b border-[#474747] px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <Link
                        href="/documents"
                        className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-3 py-1.5 text-[12px] font-medium text-[#C6C6C6] hover:text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                    >
                        ← Volver
                    </Link>
                    <h1 className="text-[24px] font-semibold tracking-tight text-[#FFFFFF]">
                        Nuevo documento
                    </h1>
                </div>
                <span className="font-mono text-[12px] text-[#919191]">
                    /documents/new
                </span>
            </header>

            {/* Contenedor del formulario */}
            <div className="p-8 max-w-3xl w-full mx-auto">
                <form
                    onSubmit={submit}
                    className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-8 flex flex-col gap-6"
                >
                    {/* Título * */}
                    <label className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-[#E2E2E2]">
                            Título *
                        </span>
                        <input
                            required
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ej. Acta de Consejo Técnico"
                            className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        />
                    </label>

                    {/* Grid de 2 columnas: Tipo * y Período */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Tipo *
                            </span>
                            <select
                                required
                                value={documentTypeId}
                                onChange={(e) => setDocumentTypeId(e.target.value)}
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            >
                                <option value="">Selecciona tipo</option>
                                {types.map((t) => (
                                    <option key={t.id} value={t.id}>
                                        {t.name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Período
                            </span>
                            <input
                                value={period}
                                onChange={(e) => setPeriod(e.target.value)}
                                placeholder="2025-2026"
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] font-mono text-[13px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>
                    </div>

                    {/* Grid de 2 columnas: Ubicación y Autor */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Ubicación
                            </span>
                            <select
                                value={locationId}
                                onChange={(e) => setLocationId(e.target.value)}
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            >
                                <option value="">— Sin asignar —</option>
                                {locations.map((l) => (
                                    <option key={l.id} value={l.id}>
                                        {l.name}
                                        {l.code ? ` (${l.code})` : ''}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Autor
                            </span>
                            <select
                                value={authorId}
                                onChange={(e) => setAuthorId(e.target.value)}
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            >
                                <option value="">— Sin autor —</option>
                                {people.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.full_name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    </div>

                    {/* Grid de 2 columnas: Fecha del documento y Confidencialidad deslizante */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Fecha del documento
                            </span>
                            <input
                                type="date"
                                value={documentDate}
                                onChange={(e) => setDocumentDate(e.target.value)}
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[44px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>

                        <div className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Confidencialidad
                            </span>
                            <div
                                role="radiogroup"
                                aria-label="Confidencialidad"
                                className="relative flex items-center p-1 rounded-[8px] bg-[#0E0E0E] border border-[#474747] min-h-[44px]"
                            >
                                <div
                                    aria-hidden="true"
                                    className="absolute top-1 bottom-1 rounded-[6px] bg-[#FFFFFF] transition-all duration-200 ease-out pointer-events-none"
                                    style={{
                                        left: `${pillStyle.left}px`,
                                        width: `${pillStyle.width}px`,
                                    }}
                                />
                                {CONFIDENTIALITIES.map((c, idx) => {
                                    const selected = confidentiality === c;
                                    return (
                                        <button
                                            key={c}
                                            type="button"
                                            role="radio"
                                            aria-checked={selected}
                                            ref={(el) => {
                                                confRefs.current[idx] = el;
                                            }}
                                            onClick={() => setConfidentiality(c)}
                                            className={`relative z-10 flex-1 px-2 py-1.5 rounded-[6px] font-mono text-[11px] font-medium transition-colors duration-150 ${selected
                                                    ? 'text-[#1B1B1B]'
                                                    : 'text-[#C6C6C6] hover:text-[#FFFFFF]'
                                                }`}
                                        >
                                            {c}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Notas */}
                    <label className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-[#E2E2E2]">
                            Notas
                        </span>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            placeholder="Observaciones adicionales sobre el documento..."
                            className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-3 text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        />
                    </label>

                    {/* Error */}
                    {error && (
                        <div
                            role="alert"
                            className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                        >
                            {error}
                        </div>
                    )}

                    {/* CTA principal con Shimmer / Destello Metálico */}
                    <div className="flex items-center justify-end gap-3 pt-2 border-t border-[#474747]">
                        <Link
                            href="/documents"
                            className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-5 py-2.5 min-h-[44px] inline-flex items-center text-[14px] font-medium text-[#C6C6C6] hover:text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                        >
                            Cancelar
                        </Link>
                        <button
                            type="submit"
                            disabled={loading}
                            className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-6 py-2.5 min-h-[44px] text-[14px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                        >
                            {loading ? 'Guardando...' : 'Crear documento'}
                        </button>
                    </div>
                </form>
            </div>
        </section>
    );
}