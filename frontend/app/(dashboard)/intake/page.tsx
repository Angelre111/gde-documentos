'use client';

import { useEffect, useRef, useState } from 'react';
import { api } from '@/lib/api-client';
import { catalogsApi } from '@/services/catalogs';
import { intakeApi } from '@/services/intake';
import type { IntakeItem, IntakeStatus } from '@/types/intake';

type Tab = 'all' | IntakeStatus;
const TABS: { key: Tab; label: string }[] = [
    { key: 'all', label: 'Todos' },
    { key: 'received', label: 'Recibidos' },
    { key: 'in_progress', label: 'En proceso' },
    { key: 'closed', label: 'Cerrados' },
    { key: 'discarded', label: 'Descartados' },
];

type PersonOption = { id: string; full_name: string };
type DocTypeOption = { id: string; name: string };

export default function IntakePage() {
    const [items, setItems] = useState<IntakeItem[]>([]);
    const [tab, setTab] = useState<Tab>('received');
    const [q, setQ] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [showNew, setShowNew] = useState(false);
    const [people, setPeople] = useState<PersonOption[]>([]);
    const [types, setTypes] = useState<DocTypeOption[]>([]);

    // Cápsula deslizante para TABS
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [pillStyle, setPillStyle] = useState({ left: 4, width: 0 });
    const activeTabIndex = Math.max(
        0,
        TABS.findIndex((t) => t.key === tab)
    );

    useEffect(() => {
        const activeEl = tabRefs.current[activeTabIndex];
        if (activeEl) {
            setPillStyle({
                left: activeEl.offsetLeft,
                width: activeEl.offsetWidth,
            });
        }
    }, [activeTabIndex]);

    async function load() {
        setLoading(true);
        setError(null);
        try {
            setItems(
                await intakeApi.list({
                    status: tab === 'all' ? undefined : tab,
                    q: q || undefined,
                })
            );
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, [tab, q]);

    useEffect(() => {
        catalogsApi
            .people()
            .then((r) => setPeople(r.data as PersonOption[]))
            .catch(() => { });
        catalogsApi
            .documentTypes()
            .then((r) => setTypes(r.data as DocTypeOption[]))
            .catch(() => { });
    }, []);

    async function handleStart(id: string) {
        try {
            await intakeApi.update(id, { status: 'in_progress' });
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    async function handleClose(item: IntakeItem) {
        const note =
            window.prompt(
                'Nota de cierre (dejá vacío para solo vincular doc):'
            ) ?? '';
        const linked =
            item.linked_document_id ??
            window.prompt('ID del documento a vincular (opcional):') ??
            '';
        if (!note.trim() && !linked.trim()) {
            alert('Necesitás una nota o vincular un documento');
            return;
        }
        try {
            await intakeApi.close(item.id, {
                resolution_note: note.trim() || null,
                linked_document_id: linked.trim() || null,
            });
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    async function handleConvert(item: IntakeItem) {
        const title = window.prompt('Título del nuevo documento:');
        if (!title?.trim()) return;
        const typeId =
            item.target_document_type_id ??
            window.prompt('ID del tipo de documento:');
        if (!typeId?.trim()) return;
        try {
            // AJUSTAR al CreateDocumentRequest real (mirar documents/new/page.tsx)
            const doc = await api.post<{ id: string }>('/api/v1/documents', {
                title: title.trim(),
                document_type_id: typeId.trim(),
            });
            await intakeApi.close(item.id, { linked_document_id: doc.id });
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error al convertir');
        }
    }

    async function handleDiscard(id: string) {
        const reason = window.prompt('Motivo de descarte:');
        if (!reason?.trim()) return;
        try {
            await intakeApi.discard(id, { resolution_note: reason.trim() });
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    return (
        <section className="flex-1 flex flex-col">
            {/* Barra superior fija con Glassmorphism Acromático */}
            <header className="sticky top-0 z-20 glass-surface border-b border-[#474747] px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <h1 className="text-[24px] font-semibold tracking-tight text-[#FFFFFF]">
                        Bandeja
                    </h1>
                    <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                        {items.length}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={() => setShowNew(true)}
                    className="btn-shimmer shrink-0 inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2.5 min-h-[40px] text-[14px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                >
                    Nuevo ingreso
                </button>
            </header>

            {/* Contenido principal */}
            <div className="p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
                {/* Pestañas con cápsula deslizante + Buscador */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div
                        role="tablist"
                        aria-label="Estado de bandeja"
                        className="relative inline-flex items-center p-1 rounded-[10px] bg-[#1B1B1B] border border-[#474747] gap-1 overflow-x-auto"
                    >
                        <div
                            aria-hidden="true"
                            className="absolute top-1 bottom-1 rounded-[8px] bg-[#FFFFFF] transition-all duration-200 ease-out pointer-events-none"
                            style={{
                                left: `${pillStyle.left}px`,
                                width: `${pillStyle.width}px`,
                            }}
                        />
                        {TABS.map((t, idx) => {
                            const selected = tab === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    role="tab"
                                    aria-selected={selected}
                                    ref={(el) => {
                                        tabRefs.current[idx] = el;
                                    }}
                                    onClick={() => setTab(t.key)}
                                    className={`relative z-10 px-4 py-1.5 min-h-[34px] rounded-[8px] text-[13px] font-medium whitespace-nowrap transition-colors duration-150 ${selected
                                            ? 'text-[#1B1B1B]'
                                            : 'text-[#C6C6C6] hover:text-[#FFFFFF]'
                                        }`}
                                >
                                    {t.label}
                                </button>
                            );
                        })}
                    </div>

                    <input
                        type="search"
                        placeholder="Buscar en descripción…"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        className="w-full sm:w-72 rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2 min-h-[40px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </div>

                {/* Formulario de nuevo ingreso */}
                {showNew && (
                    <NewIntakeForm
                        people={people}
                        types={types}
                        onDone={() => {
                            setShowNew(false);
                            load();
                        }}
                        onCancel={() => setShowNew(false)}
                    />
                )}

                {/* Estados */}
                {loading && (
                    <p className="font-mono text-[12px] text-[#919191]">Cargando…</p>
                )}
                {error && (
                    <div
                        role="alert"
                        className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                    >
                        {error}
                    </div>
                )}

                {/* Tabla de ingresos */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] overflow-hidden">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-[#474747] bg-[#0E0E0E]">
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Descripción
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Entregó
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Recibido
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Vence
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Estado
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6] text-right">
                                    Acciones
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[#474747]">
                            {items.map((it) => {
                                const terminal =
                                    it.status === 'closed' || it.status === 'discarded';
                                return (
                                    <tr
                                        key={it.id}
                                        className="transition-colors duration-150 hover:bg-[#2A2A2A]"
                                    >
                                        <td className="px-5 py-3.5 text-[14px] text-[#FFFFFF]">
                                            <div>{it.description}</div>
                                            {it.target_document_type_name && (
                                                <div className="mt-0.5 font-mono text-[11px] text-[#919191]">
                                                    → {it.target_document_type_name}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 text-[13px] text-[#E2E2E2]">
                                            {it.delivered_by_name ?? it.delivered_by_text ?? '—'}
                                        </td>
                                        <td className="px-5 py-3.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                            {new Date(it.received_at).toLocaleString()}
                                        </td>
                                        <td className="px-5 py-3.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                            {it.due_at ? new Date(it.due_at).toLocaleString() : '—'}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <span className="inline-flex items-center rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-0.5 text-[12px] font-medium text-[#C6C6C6]">
                                                {it.status}
                                            </span>
                                            {it.linked_document_code && (
                                                <div className="mt-1 font-mono text-[11px] text-[#919191]">
                                                    {it.linked_document_code}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            {!terminal ? (
                                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                                    {it.status === 'received' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleStart(it.id)}
                                                            className="btn-shimmer rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-3 py-1.5 text-[12px] font-semibold hover:bg-[#D4D4D4] transition-colors duration-150"
                                                        >
                                                            Iniciar
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleClose(it)}
                                                        className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3 py-1.5 text-[12px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                                                    >
                                                        Cerrar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleConvert(it)}
                                                        className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3 py-1.5 text-[12px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                                                    >
                                                        Convertir en doc
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDiscard(it.id)}
                                                        className="rounded-[8px] bg-[#93000A]/50 border border-[#FFB4AB]/40 px-3 py-1.5 text-[12px] font-medium text-[#FFDAD6] hover:bg-[#93000A] transition-colors duration-150"
                                                    >
                                                        Descartar
                                                    </button>
                                                </div>
                                            ) : (
                                                <span className="text-[12px] text-[#919191]">
                                                    {it.resolution_note ?? ''}
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                            {!loading && items.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={6}
                                        className="px-5 py-8 text-center text-[13px] text-[#919191]"
                                    >
                                        Sin ítems
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </section>
    );
}

function NewIntakeForm({
    people,
    types,
    onDone,
    onCancel,
}: {
    people: PersonOption[];
    types: DocTypeOption[];
    onDone: () => void;
    onCancel: () => void;
}) {
    const [description, setDescription] = useState('');
    const [personId, setPersonId] = useState('');
    const [text, setText] = useState('');
    const [dueAt, setDueAt] = useState('');
    const [typeId, setTypeId] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            await intakeApi.create({
                description,
                delivered_by_person_id: personId || null,
                delivered_by_text: personId ? null : text || null,
                due_at: dueAt ? new Date(dueAt).toISOString() : null,
                target_document_type_id: typeId || null,
            });
            onDone();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    return (
        <form
            onSubmit={submit}
            className="rounded-[12px] glass-surface border border-[#474747] p-6 flex flex-col gap-5"
        >
            <div className="flex items-center justify-between border-b border-[#474747] pb-3">
                <h2 className="text-[16px] font-semibold text-[#FFFFFF]">
                    Nuevo ingreso
                </h2>
                <button
                    type="button"
                    onClick={onCancel}
                    className="text-[12px] text-[#919191] hover:text-[#FFFFFF] transition-colors duration-150"
                >
                    Cerrar
                </button>
            </div>

            <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#E2E2E2]">
                    Descripción
                </span>
                <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    required
                    rows={3}
                    className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-3 text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">
                        Entregó (persona)
                    </span>
                    <select
                        value={personId}
                        onChange={(e) => setPersonId(e.target.value)}
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    >
                        <option value="">— usar texto libre —</option>
                        {people.map((p) => (
                            <option key={p.id} value={p.id}>
                                {p.full_name}
                            </option>
                        ))}
                    </select>
                </label>

                {!personId && (
                    <label className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-[#E2E2E2]">
                            Entregó (texto)
                        </span>
                        <input
                            value={text}
                            onChange={(e) => setText(e.target.value)}
                            className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        />
                    </label>
                )}

                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">
                        Vence (opcional)
                    </span>
                    <input
                        type="datetime-local"
                        value={dueAt}
                        onChange={(e) => setDueAt(e.target.value)}
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">
                        Tipo de documento esperado
                    </span>
                    <select
                        value={typeId}
                        onChange={(e) => setTypeId(e.target.value)}
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    >
                        <option value="">—</option>
                        {types.map((t) => (
                            <option key={t.id} value={t.id}>
                                {t.name}
                            </option>
                        ))}
                    </select>
                </label>
            </div>

            {error && (
                <div
                    role="alert"
                    className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                >
                    {error}
                </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#474747]">
                <button
                    type="button"
                    onClick={onCancel}
                    className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] text-[#C6C6C6] px-4 py-2 min-h-[40px] text-[13px] font-medium hover:text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                >
                    Cancelar
                </button>
                <button
                    type="submit"
                    disabled={busy}
                    className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2 min-h-[40px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                >
                    {busy ? 'Creando…' : 'Crear'}
                </button>
            </div>
        </form>
    );
}