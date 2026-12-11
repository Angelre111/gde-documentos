'use client';

import { useEffect, useState } from 'react';
import { catalogsApi } from '@/services/catalogs';
import type { Person } from '@/services/catalogs';

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '—';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function PeoplePage() {
    const [items, setItems] = useState<Person[]>([]);
    const [showInactive, setShowInactive] = useState(false);
    const [q, setQ] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const [showNew, setShowNew] = useState(false);
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [role, setRole] = useState('');

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editFullName, setEditFullName] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPhone, setEditPhone] = useState('');
    const [editRole, setEditRole] = useState('');

    async function load() {
        setError(null);
        try {
            const r = await catalogsApi.people({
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
        if (!fullName.trim()) return;
        setBusy(true);
        setError(null);
        try {
            await catalogsApi.createPerson({
                full_name: fullName.trim(),
                email: email.trim() || null,
                phone: phone.trim() || null,
                role: role.trim() || null,
            });
            setFullName('');
            setEmail('');
            setPhone('');
            setRole('');
            setShowNew(false);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    function startEdit(p: Person) {
        setEditingId(p.id);
        setEditFullName(p.full_name);
        setEditEmail(p.email ?? '');
        setEditPhone(p.phone ?? '');
        setEditRole(p.role ?? '');
    }

    async function saveEdit(id: string) {
        if (!editFullName.trim()) return;
        setBusy(true);
        setError(null);
        try {
            await catalogsApi.updatePerson(id, {
                full_name: editFullName.trim(),
                email: editEmail.trim() || null,
                phone: editPhone.trim() || null,
                role: editRole.trim() || null,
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
        if (!confirm('¿Eliminar esta persona?')) return;
        setError(null);
        try {
            await catalogsApi.removePerson(id);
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
                    <div>
                        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#919191]">
                            Catálogos del sistema
                        </p>
                        <div className="flex items-center gap-3 mt-0.5">
                            <h1 className="text-2xl font-semibold tracking-tight text-[#FFFFFF]">
                                Personas
                            </h1>
                            <span className="font-mono text-xs text-[#C6C6C6] border border-[#474747] bg-[#1B1B1B] rounded-md px-2 py-0.5 tabular-nums">
                                {items.length}
                            </span>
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
                        {showNew ? 'Cancelar' : 'Nueva persona'}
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
                            {activeCount} activas
                        </span>

                        <label className="inline-flex items-center gap-2.5 cursor-pointer select-none text-xs font-medium text-[#E2E2E2] hover:text-[#FFFFFF] transition-colors">
                            <input
                                type="checkbox"
                                checked={showInactive}
                                onChange={(e) => setShowInactive(e.target.checked)}
                                className="h-4 w-4 rounded border border-[#474747] bg-[#131313] accent-[#FFFFFF] cursor-pointer"
                            />
                            Mostrar inactivas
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
                                    Alta en directorio
                                </p>
                                <h2 className="text-base font-semibold text-[#FFFFFF] mt-0.5">
                                    Registrar persona
                                </h2>
                            </div>
                            <span className="font-mono text-[11px] text-[#919191]">
                                Campos obligatorios *
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                            <label className="md:col-span-4 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>
                                    Nombre completo <span className="text-[#FFFFFF]">*</span>
                                </span>
                                <input
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    required
                                    placeholder="Ej. María Fernanda López"
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none transition-colors"
                                />
                            </label>

                            <label className="md:col-span-3 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>Email</span>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="nombre@institucion.edu"
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none transition-colors"
                                />
                            </label>

                            <label className="md:col-span-2 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>Teléfono</span>
                                <input
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+52 55 0000 0000"
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm font-mono text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none transition-colors"
                                />
                            </label>

                            <label className="md:col-span-3 flex flex-col gap-1.5 text-xs font-medium text-[#C6C6C6]">
                                <span>Rol</span>
                                <input
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    placeholder="Ej. Coordinación académica"
                                    className="rounded-lg border border-[#474747] bg-[#131313] px-3 py-2 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none transition-colors"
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

                {/* Tabla principal de personas */}
                <div className="rounded-xl border border-[#474747] bg-[#1B1B1B] overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-[#474747] bg-[#131313]/70 text-[11px] font-mono uppercase tracking-[0.1em] text-[#919191]">
                                    <th className="py-3.5 px-5 font-medium">Nombre</th>
                                    <th className="py-3.5 px-5 font-medium">Email</th>
                                    <th className="py-3.5 px-5 font-medium">Teléfono</th>
                                    <th className="py-3.5 px-5 font-medium">Rol</th>
                                    <th className="py-3.5 px-5 font-medium">Activa</th>
                                    <th className="py-3.5 px-5 font-medium text-right">Acciones</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#2A2A2A] text-sm">
                                {items.map((p) =>
                                    editingId === p.id ? (
                                        <tr key={p.id} className="bg-[#222222]/80">
                                            <td className="py-3 px-5">
                                                <input
                                                    value={editFullName}
                                                    onChange={(e) => setEditFullName(e.target.value)}
                                                    aria-label="Nombre completo"
                                                    className="w-full rounded-lg border border-[#919191] bg-[#131313] px-3 py-1.5 text-sm text-[#FFFFFF] focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5">
                                                <input
                                                    type="email"
                                                    value={editEmail}
                                                    onChange={(e) => setEditEmail(e.target.value)}
                                                    aria-label="Email"
                                                    placeholder="—"
                                                    className="w-full rounded-lg border border-[#474747] bg-[#131313] px-3 py-1.5 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5">
                                                <input
                                                    value={editPhone}
                                                    onChange={(e) => setEditPhone(e.target.value)}
                                                    aria-label="Teléfono"
                                                    placeholder="—"
                                                    className="w-full rounded-lg border border-[#474747] bg-[#131313] px-3 py-1.5 text-sm font-mono text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5">
                                                <input
                                                    value={editRole}
                                                    onChange={(e) => setEditRole(e.target.value)}
                                                    aria-label="Rol"
                                                    placeholder="—"
                                                    className="w-full rounded-lg border border-[#474747] bg-[#131313] px-3 py-1.5 text-sm text-[#FFFFFF] placeholder:text-[#636363] focus:border-[#FFFFFF] focus:outline-none"
                                                />
                                            </td>
                                            <td className="py-3 px-5">
                                                <span
                                                    className={
                                                        p.active
                                                            ? 'inline-flex items-center gap-1.5 rounded-full border border-[#FFFFFF]/30 bg-[#FFFFFF]/10 px-2.5 py-0.5 text-[11px] font-mono text-[#FFFFFF]'
                                                            : 'inline-flex items-center gap-1.5 rounded-full border border-[#474747] bg-[#131313] px-2.5 py-0.5 text-[11px] font-mono text-[#919191]'
                                                    }
                                                >
                                                    <span
                                                        className={
                                                            p.active
                                                                ? 'h-1.5 w-1.5 rounded-full bg-[#FFFFFF]'
                                                                : 'h-1.5 w-1.5 rounded-full bg-[#636363]'
                                                        }
                                                    />
                                                    {p.active ? 'sí' : 'no'}
                                                </span>
                                            </td>
                                            <td className="py-3 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => saveEdit(p.id)}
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
                                            key={p.id}
                                            className="hover:bg-[#222222]/50 transition-colors"
                                        >
                                            <td className="py-3.5 px-5 font-medium text-[#FFFFFF]">
                                                <div className="flex items-center gap-3">
                                                    <span className="h-7 w-7 rounded-full border border-[#474747] bg-[#131313] flex items-center justify-center font-mono text-[11px] text-[#E2E2E2] shrink-0">
                                                        {getInitials(p.full_name)}
                                                    </span>
                                                    <span>{p.full_name}</span>
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-5 text-[#C6C6C6]">
                                                {p.email ?? '—'}
                                            </td>
                                            <td className="py-3.5 px-5 font-mono text-xs text-[#C6C6C6] tabular-nums">
                                                {p.phone ?? '—'}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                {p.role ? (
                                                    <span className="inline-block rounded border border-[#474747] bg-[#131313] px-2 py-0.5 text-xs text-[#E2E2E2]">
                                                        {p.role}
                                                    </span>
                                                ) : (
                                                    <span className="text-[#919191]">—</span>
                                                )}
                                            </td>
                                            <td className="py-3.5 px-5">
                                                <span
                                                    className={
                                                        p.active
                                                            ? 'inline-flex items-center gap-1.5 rounded-full border border-[#FFFFFF]/30 bg-[#FFFFFF]/10 px-2.5 py-0.5 text-[11px] font-mono text-[#FFFFFF]'
                                                            : 'inline-flex items-center gap-1.5 rounded-full border border-[#474747] bg-[#131313] px-2.5 py-0.5 text-[11px] font-mono text-[#919191]'
                                                    }
                                                >
                                                    <span
                                                        className={
                                                            p.active
                                                                ? 'h-1.5 w-1.5 rounded-full bg-[#FFFFFF]'
                                                                : 'h-1.5 w-1.5 rounded-full bg-[#636363]'
                                                        }
                                                    />
                                                    {p.active ? 'sí' : 'no'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => startEdit(p)}
                                                        className="rounded-lg border border-[#474747] px-3 py-1.5 text-xs font-medium text-[#E2E2E2] hover:border-[#919191] hover:text-[#FFFFFF] transition-colors"
                                                    >
                                                        Editar
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => remove(p.id)}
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
                                            colSpan={6}
                                            className="py-12 px-5 text-center text-sm text-[#919191]"
                                        >
                                            Sin personas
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