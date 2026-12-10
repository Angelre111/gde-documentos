'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { committeesApi, committeeKindsApi } from '@/services/committees';
import type {
    Committee,
    CommitteeKind,
    CommitteeStatus,
} from '@/types/committee';

const STATUS_OPTIONS: { value: CommitteeStatus | ''; label: string }[] = [
    { value: '', label: 'Todos' },
    { value: 'active', label: 'Activos' },
    { value: 'inactive', label: 'Inactivos' },
];

export default function CommitteesPage() {
    const [items, setItems] = useState<Committee[]>([]);
    const [kinds, setKinds] = useState<CommitteeKind[]>([]);
    const [kindId, setKindId] = useState('');
    const [status, setStatus] = useState<CommitteeStatus | ''>('');
    const [q, setQ] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [showNew, setShowNew] = useState(false);

    // Cápsula deslizante para filtro de Estado
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const [pillStyle, setPillStyle] = useState({ left: 4, width: 0 });
    const activeIndex = Math.max(
        0,
        STATUS_OPTIONS.findIndex((opt) => opt.value === status)
    );

    useEffect(() => {
        const activeEl = tabRefs.current[activeIndex];
        if (activeEl) {
            setPillStyle({
                left: activeEl.offsetLeft,
                width: activeEl.offsetWidth,
            });
        }
    }, [activeIndex]);

    async function load() {
        setLoading(true);
        setError(null);
        try {
            setItems(
                await committeesApi.list({
                    kind_id: kindId || undefined,
                    status: (status || undefined) as CommitteeStatus | undefined,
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
    }, [kindId, status, q]);

    useEffect(() => {
        committeeKindsApi
            .list()
            .then(setKinds)
            .catch(() => { });
    }, []);

    async function handleDelete(id: string) {
        if (!confirm('¿Eliminar este comité?')) return;
        try {
            await committeesApi.remove(id);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    async function handleToggle(c: Committee) {
        try {
            if (c.status === 'active') await committeesApi.deactivate(c.id);
            else await committeesApi.activate(c.id);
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
                        Comités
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
                    Nuevo comité
                </button>
            </header>

            {/* Contenido principal */}
            <div className="p-8 max-w-6xl w-full mx-auto flex flex-col gap-6">
                {/* Filtros: Cápsula deslizante de Estado + Tipo + Buscador */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <div
                            role="tablist"
                            aria-label="Estado de comités"
                            className="relative inline-flex items-center p-1 rounded-[10px] bg-[#1B1B1B] border border-[#474747] gap-1"
                        >
                            <div
                                aria-hidden="true"
                                className="absolute top-1 bottom-1 rounded-[8px] bg-[#FFFFFF] transition-all duration-200 ease-out pointer-events-none"
                                style={{
                                    left: `${pillStyle.left}px`,
                                    width: `${pillStyle.width}px`,
                                }}
                            />
                            {STATUS_OPTIONS.map((opt, idx) => {
                                const selected = opt.value === status;
                                return (
                                    <button
                                        key={opt.label}
                                        type="button"
                                        role="tab"
                                        aria-selected={selected}
                                        ref={(el) => {
                                            tabRefs.current[idx] = el;
                                        }}
                                        onClick={() => setStatus(opt.value)}
                                        className={`relative z-10 px-4 py-1.5 min-h-[34px] rounded-[8px] text-[13px] font-medium transition-colors duration-150 ${selected
                                                ? 'text-[#1B1B1B]'
                                                : 'text-[#C6C6C6] hover:text-[#FFFFFF]'
                                            }`}
                                    >
                                        {opt.label}
                                    </button>
                                );
                            })}
                        </div>

                        <select
                            aria-label="Tipo"
                            value={kindId}
                            onChange={(e) => setKindId(e.target.value)}
                            className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        >
                            <option value="">Todos los tipos</option>
                            {kinds.map((k) => (
                                <option key={k.id} value={k.id}>
                                    {k.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <input
                        type="search"
                        placeholder="Buscar…"
                        value={q}
                        onChange={(e) => setQ(e.target.value)}
                        className="w-full sm:w-64 rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </div>

                {/* Formulario de nuevo comité */}
                {showNew && (
                    <NewCommitteeForm
                        kinds={kinds}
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

                {/* Tabla de comités */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] overflow-hidden">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-[#474747] bg-[#0E0E0E]">
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Nombre
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Tipo
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Periodo
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Coordinador
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Miembros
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
                            {items.map((c) => (
                                <tr
                                    key={c.id}
                                    className="transition-colors duration-150 hover:bg-[#2A2A2A]"
                                >
                                    <td className="px-5 py-3.5 text-[14px] font-medium text-[#FFFFFF]">
                                        <Link
                                            href={`/committees/${c.id}`}
                                            className="hover:underline underline-offset-4"
                                        >
                                            {c.name}
                                        </Link>
                                    </td>
                                    <td className="px-5 py-3.5 text-[13px] text-[#C6C6C6]">
                                        {c.kind_name ?? '—'}
                                    </td>
                                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                        {c.period}
                                    </td>
                                    <td className="px-5 py-3.5 text-[13px] text-[#E2E2E2]">
                                        {c.coordinator_name ?? '—'}
                                    </td>
                                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#E2E2E2] tabular-nums">
                                        {c.member_count}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <span
                                            className={`inline-flex items-center rounded-[4px] border px-2.5 py-0.5 text-[12px] font-medium ${c.status === 'active'
                                                    ? 'bg-[#FFFFFF]/10 border-[#FFFFFF]/30 text-[#FFFFFF]'
                                                    : 'bg-[#2A2A2A] border-[#474747] text-[#919191]'
                                                }`}
                                        >
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 text-right">
                                        <div className="inline-flex items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleToggle(c)}
                                                className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3 py-1.5 text-[12px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                                            >
                                                {c.status === 'active' ? 'Desactivar' : 'Activar'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(c.id)}
                                                className="rounded-[8px] bg-[#93000A]/50 border border-[#FFB4AB]/40 px-3 py-1.5 text-[12px] font-medium text-[#FFDAD6] hover:bg-[#93000A] transition-colors duration-150"
                                            >
                                                Eliminar
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {!loading && items.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={7}
                                        className="px-5 py-8 text-center text-[13px] text-[#919191]"
                                    >
                                        Sin comités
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

function NewCommitteeForm({
    kinds,
    onDone,
    onCancel,
}: {
    kinds: CommitteeKind[];
    onDone: () => void;
    onCancel: () => void;
}) {
    const [kindId, setKindId] = useState('');
    const [name, setName] = useState('');
    const [period, setPeriod] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [notes, setNotes] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            await committeesApi.create({
                kind_id: kindId,
                name,
                period,
                start_date: startDate || null,
                end_date: endDate || null,
                notes: notes || null,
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
                    Nuevo comité
                </h2>
                <button
                    type="button"
                    onClick={onCancel}
                    className="text-[12px] text-[#919191] hover:text-[#FFFFFF] transition-colors duration-150"
                >
                    Cerrar
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">Tipo</span>
                    <select
                        value={kindId}
                        onChange={(e) => setKindId(e.target.value)}
                        required
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    >
                        <option value="">—</option>
                        {kinds.map((k) => (
                            <option key={k.id} value={k.id}>
                                {k.name}
                            </option>
                        ))}
                    </select>
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">Nombre</span>
                    <input
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">
                        Periodo
                    </span>
                    <input
                        value={period}
                        onChange={(e) => setPeriod(e.target.value)}
                        required
                        placeholder="2025-2026"
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">Inicio</span>
                    <input
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </label>

                <label className="flex flex-col gap-1.5">
                    <span className="text-[12px] font-medium text-[#E2E2E2]">Fin</span>
                    <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                    />
                </label>
            </div>

            <label className="flex flex-col gap-1.5">
                <span className="text-[12px] font-medium text-[#E2E2E2]">Notas</span>
                <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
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
                    {busy ? '…' : 'Crear'}
                </button>
            </div>
        </form>
    );
}