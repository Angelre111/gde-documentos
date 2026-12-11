'use client';

import { useEffect, useState } from 'react';
import { catalogsApi } from '@/services/catalogs';
import type { DocumentType } from '@/services/catalogs';

export default function DocumentTypesPage() {
    const [items, setItems] = useState<DocumentType[]>([]);
    const [showInactive, setShowInactive] = useState(false);
    const [q, setQ] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // form de alta
    const [showNew, setShowNew] = useState(false);
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [sortOrder, setSortOrder] = useState('0');

    // edición inline
    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');
    const [editDescription, setEditDescription] = useState('');
    const [editSortOrder, setEditSortOrder] = useState('0');

    async function load() {
        setError(null);
        try {
            const r = await catalogsApi.documentTypes({
                q: q || undefined,
                include_inactive: showInactive || undefined,
            });
            setItems(r.data);
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    useEffect(() => {
        load();
    }, [q, showInactive]);

    async function createNew(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true);
        setError(null);
        try {
            await catalogsApi.createDocumentType({
                name: name.trim(),
                description: description.trim() || null,
                sort_order: Number(sortOrder) || 0,
            });
            setName('');
            setDescription('');
            setSortOrder('0');
            setShowNew(false);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    function startEdit(t: DocumentType) {
        setEditingId(t.id);
        setEditName(t.name);
        setEditDescription(t.description ?? '');
        setEditSortOrder(String(t.sort_order));
    }

    async function saveEdit(id: string) {
        if (!editName.trim()) return;
        setBusy(true);
        setError(null);
        try {
            await catalogsApi.updateDocumentType(id, {
                name: editName.trim(),
                description: editDescription.trim() || null,
                sort_order: Number(editSortOrder) || 0,
            });
            setEditingId(null);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    async function remove(id: string) {
        if (!confirm('¿Eliminar este tipo de documento?')) return;
        setError(null);
        try {
            await catalogsApi.removeDocumentType(id);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    const activeCount = items.filter((i) => i.active).length;

    return (
        <div className="flex flex-col min-h-screen">
            {/* Encabezado fijo con Glassmorphism Acromático */}
            <header className="glass-surface sticky top-0 z-20 border-b border-[#474747] px-6 md:px-8 py-4">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div>
                            <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#919191]">
                                Catálogos del sistema
                            </p>
                            <div className="flex items-center gap-3 mt-0.5">
                                <h1 className="text-2xl font-semibold tracking-tight text-[#FFFFFF]">
                                    Tipos de documento
                                </h1>
                                <span className="font-mono text-xs text-[#C6C6C6] border border-[#474747] bg-[#1B1B1B] rounded-md px-2 py-0.5 tabular-nums">
                                    {items.length}
                                </span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => setShowNew((v) => !v)}
                        className={
                            showNew
                                ? 'rounded-lg border border-[#474747] bg-[#1B1B1B] px-4 py-2 text-xs font-medium text-[#E2E2E2] hover:border-[#919191] hover:text-[#FFFFFF] transition-colors'
                                : 'btn-shimmer rounded-lg bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#131313] hover:bg-[#E2E2E2] transition-colors'
                        }
                    >
                        {showNew ? 'Cancelar' : 'Nuevo tipo'}
                    </button>
                </div>
            </header>

            <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
                {/* Barra de búsqueda y filtro */}
                <section
                    aria-label="Filtros de búsqueda"
                    className="rounded-xl border border-[#474747] bg-[#1B1B1B] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                    <div className="relative flex-1 max-w-md">
                        <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            fill="none"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#919191]"
                        >
                            <path
                                d="M14.5 14.5L18 18M16.5 9.5a7 7 0 11-14 0 7 7 0 0114 0z"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                            />
                        </svg>
                        <input
                            type="search"
                            placeholder="Buscar…"
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            className="w-full rounded-lg border border-[#474747] bg-[#131313] pl-9 pr-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#919191] focus:border-[#FFFFFF] focus:outline-none transition-colors"
                        />
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-5">
                        <span className="hidden md:inline-block font-mono text-xs text-[#919191] tabular-nums">
                            {activeCount} activos
                        </span>

                        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-medium text-[#E2E2E2] hover:text-[#FFFFFF] transition-colors">
                            <input
                                type="checkbox"
                                checked={showInactive}
                                onChange={(e) => setShowInactive(e.target.checked)}
                                className="h-4 w-4 rounded border border-[#474747] bg-[#131313] accent-[#FFFFFF] cursor-pointer"
                            />
                            Mostrar inactivos
                        </label>
                    </div>
                </section>

                {/* Formulario de alta colapsable */}
                {showNew && (
                    <form
                        onSubmit={createNew}
                        className="rounded-xl border border-[#919191]/60 bg-[#1B1B1B] p-6 space-y-5"
                    >
                        <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
                            <div>
                                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#919191]">
                                    Alta en catálogo
                                </p>
                                <h2 className="text-base font-semibold text-[#FFFFFF] mt-0.5">
                                    Registrar tipo de documento
                                </h2>
                            </div>
                            <span className="font-mono text-[11px] text-[#919191]">
                                Campos obligatorios *
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                            <label className="md:col-span-4 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>
                                    Nombre <span className="text-[#FFFFFF]">*</span>
                                </span>
                                <input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    placeholder="Ej. Acta constitutiva"
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none transition-colors"
                                />
                            </label>

                            <label className="md:col-span-6 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>Descripción</span>
                                <input
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Descripción breve o alcance del tipo documental"
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none transition-colors"
                                />
                            </label>

                            <label className="md:col-span-2 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>Orden</span>
                                <input
                                    type="number"
                                    value={sortOrder}
                                    onChange={(e) => setSortOrder(e.target.value)}
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm text-[#FFFFFF] font-mono tabular-nums focus:border-[#FFFFFF] focus:outline-none transition-colors"
                                />
                            </label>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <button
                                type="button"
                                onClick={() => setShowNew(false)}
                                className="rounded-lg border border-[#474747] px-4 py-2 text-xs font-medium text-[#C6C6C6] hover:border-[#919191] hover:text-[#FFFFFF] transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="submit"
                                disabled={busy}
                                className="btn-shimmer rounded-lg bg-[#FFFFFF] px-5 py-2 text-xs font-semibold text-[#131313] hover:bg-[#E2E2E2] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {busy ? 'Creando…' : 'Crear'}
                            </button>
                        </div>
                    </form>
                )}

                {/* Alerta de error */}
                {error && (
                    <div
                        role="alert"
                        className="rounded-xl border border-[#FFB4AB]/40 bg-[#93000A]/20 px-4 py-3 text-sm text-[#FFB4AB] flex items-center gap-3"
                    >
                        <span className="h-2 w-2 rounded-full bg-[#FFB4AB] shrink-0" />
                        <p className="font-medium">{error}</p>
                    </div>
                )}

                {/* Tabla principal de tipos de documento */}
                <div className="rounded-xl border border-[#474747] bg-[#1B1B1B] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[#474747] bg-[#131313]/70 text-[11px] font-mono uppercase tracking-[0.1em] text-[#919191]">
                                    <th className="py-3.5 px-5 font-medium">Nombre</th>
                                    <th className="py-3.5 px-5 font-medium">Descripción</th>
                                    <th className="py-3.5 px-5 font-medium text-right">Orden</th>
                                    <th className="py-3.5 px-5 font-medium">Activo</th>
                                    <th className="py-3.5 px-5 font-medium text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2A2A2A] text-sm">
                                {items.map((t) =>
                                    editingId === t.id ? (
                                        <tr key={t.id} className="bg-[#222222]/80">
                                            <td className="py-3 px-5">
                                                <input
                                                    value={editName}
                                                    onChange={(e) => setEditName(e.target.value)}
                                                    aria-label="Nombre"
                                                    className="w-full rounded-lg border border-[#919191] bg-[#131313] px-3 py-1.5 text-sm text-[#FFFFFF] focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5">
                                                <input
                                                    value={editDescription}
                                                    onChange={(e) => setEditDescription(e.target.value)}
                                                    aria-label="Descripción"
                                                    placeholder="—"
                                                    className="w-full rounded-lg border border-[#474747] bg-[#131313] px-3 py-1.5 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5 text-right">
                                                <input
                                                    type="number"
                                                    value={editSortOrder}
                                                    onChange={(e) => setEditSortOrder(e.target.value)}
                                                    aria-label="Orden"
                                                    className="w-20 ml-auto rounded-lg border border-[#474747] bg-[#131313] px-2.5 py-1.5 text-right text-sm font-mono text-[#FFFFFF] tabular-nums focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5">
                                                <span
                                                    className={
                                                        t.active
                                                            ? 'inline-flex items-center gap-1.5 rounded-full border border-[#FFFFFF]/30 bg-[#FFFFFF]/10 px-2.5 py-0.5 text-[11px] font-mono text-[#FFFFFF]'
                                                            : 'inline-flex items-center gap-1.5 rounded-full border border-[#474747] bg-[#131313] px-2.5 py-0.5 text-[11px] font-mono text-[#919191]'
                                                    }
                                                >
                                                    <span
                                                        className={
                                                            t.active
                                                                ? 'h-1.5 w-1.5 rounded-full bg-[#FFFFFF]'
                                                                : 'h-1.5 w-1.5 rounded-full bg-[#636363]'
                                                        }
                                                    />
                                                    {t.active ? 'sí' : 'no'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => saveEdit(t.id)}
                                                        disabled={busy}
                                                        className="rounded-lg bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#131313] hover:bg-[#E2E2E2] disabled:opacity-50 transition-colors"
                                                    >
                                                        Guardar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingId(null)}
                                                        className="rounded-lg border border-[#474747] px-3 py-1.5 text-xs font-medium text-[#C6C6C6] hover:border-[#919191] hover:text-[#FFFFFF] transition-colors"
                                                    >
                                                        Cancelar
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ) : (
                                        <tr
                                            key={t.id}
                                            className="hover:bg-[#222222]/50 transition-colors"
                                        >
                                            <td className="py-3.5 px-5 font-medium text-[#FFFFFF]">
                                                {t.name}
                                            </td>
                                            <td className="py-3.5 px-5 text-[#C6C6C6]">
                                                {t.description ?? '—'}
                                            </td>
                                            <td className="py-3.5 px-5 text-right font-mono text-xs text-[#C6C6C6] tabular-nums">
                                                {t.sort_order}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <span
                                                    className={
                                                        t.active
                                                            ? 'inline-flex items-center gap-1.5 rounded-full border border-[#FFFFFF]/30 bg-[#FFFFFF]/10 px-2.5 py-0.5 text-[11px] font-mono text-[#FFFFFF]'
                                                            : 'inline-flex items-center gap-1.5 rounded-full border border-[#474747] bg-[#131313] px-2.5 py-0.5 text-[11px] font-mono text-[#919191]'
                                                    }
                                                >
                                                    <span
                                                        className={
                                                            t.active
                                                                ? 'h-1.5 w-1.5 rounded-full bg-[#FFFFFF]'
                                                                : 'h-1.5 w-1.5 rounded-full bg-[#636363]'
                                                        }
                                                    />
                                                    {t.active ? 'sí' : 'no'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => startEdit(t)}
                                                        className="rounded-lg border border-[#474747] px-3 py-1.5 text-xs font-medium text-[#E2E2E2] hover:border-[#919191] hover:text-[#FFFFFF] transition-colors"
                                                    >
                                                        Editar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => remove(t.id)}
                                                        className="rounded-lg border border-[#474747] px-3 py-1.5 text-xs font-medium text-[#919191] hover:border-[#FFB4AB]/50 hover:text-[#FFB4AB] hover:bg-[#93000A]/15 transition-colors"
                                                    >
                                                        Eliminar
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    )
                                )}

                                {items.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={5}
                                            className="py-12 px-5 text-center text-sm text-[#919191]"
                                        >
                                            Sin tipos de documento
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}