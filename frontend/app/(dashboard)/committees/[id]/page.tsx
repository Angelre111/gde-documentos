'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { catalogsApi } from '@/services/catalogs';
import { committeesApi, committeeKindsApi } from '@/services/committees';
import type {
    Committee,
    CommitteeKind,
    CommitteeMember,
} from '@/types/committee';

type PersonOption = { id: string; full_name: string };

export default function CommitteeDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params.id;

    const [committee, setCommittee] = useState<Committee | null>(null);
    const [members, setMembers] = useState<CommitteeMember[]>([]);
    const [kinds, setKinds] = useState<CommitteeKind[]>([]);
    const [people, setPeople] = useState<PersonOption[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    // edit fields
    const [edit, setEdit] = useState(false);
    const [name, setName] = useState('');
    const [period, setPeriod] = useState('');
    const [kindId, setKindId] = useState('');
    const [notes, setNotes] = useState('');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // add member
    const [newPersonId, setNewPersonId] = useState('');
    const [newRole, setNewRole] = useState('');

    async function load() {
        try {
            const [c, m] = await Promise.all([
                committeesApi.get(id),
                committeesApi.listMembers(id),
            ]);
            setCommittee(c);
            setMembers(m);
            setName(c.name);
            setPeriod(c.period);
            setKindId(c.kind_id);
            setNotes(c.notes ?? '');
            setStartDate(c.start_date ?? '');
            setEndDate(c.end_date ?? '');
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    useEffect(() => {
        load();
    }, [id]);

    useEffect(() => {
        committeeKindsApi
            .list()
            .then(setKinds)
            .catch(() => { });
        catalogsApi
            .people()
            .then((r) => setPeople(r.data as PersonOption[]))
            .catch(() => { });
    }, []);

    async function saveEdit(e: React.FormEvent) {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await committeesApi.update(id, {
                kind_id: kindId,
                name,
                period,
                notes: notes || null,
                start_date: startDate || null,
                end_date: endDate || null,
            });
            setEdit(false);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    async function toggleStatus() {
        if (!committee) return;
        try {
            if (committee.status === 'active') await committeesApi.deactivate(id);
            else await committeesApi.activate(id);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    async function addMember(e: React.FormEvent) {
        e.preventDefault();
        if (!newPersonId) return;
        setBusy(true);
        setError(null);
        try {
            const rows = await committeesApi.addMember(id, {
                person_id: newPersonId,
                role: newRole || null,
            });
            setMembers(rows);
            setNewPersonId('');
            setNewRole('');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    async function removeMember(personId: string) {
        if (!confirm('¿Quitar a esta persona del comité?')) return;
        try {
            await committeesApi.removeMember(id, personId);
            setMembers(await committeesApi.listMembers(id));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    if (!committee) {
        return (
            <div className="p-8 max-w-4xl w-full mx-auto">
                {error ? (
                    <div
                        role="alert"
                        className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                    >
                        {error}
                    </div>
                ) : (
                    <p className="font-mono text-[12px] text-[#919191]">Cargando…</p>
                )}
            </div>
        );
    }

    return (
        <section className="flex-1 flex flex-col">
            {/* Barra superior fija con Glassmorphism Acromático */}
            <header className="sticky top-0 z-20 glass-surface border-b border-[#474747] px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                    <Link
                        href="/committees"
                        className="shrink-0 rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-3 py-1.5 text-[12px] font-medium text-[#C6C6C6] hover:text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                    >
                        ← Volver
                    </Link>
                    <h1 className="text-[20px] font-semibold tracking-tight text-[#FFFFFF] truncate">
                        {committee.name}
                    </h1>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                    <button
                        type="button"
                        onClick={toggleStatus}
                        className="rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-3.5 py-1.5 min-h-[36px] text-[13px] font-medium text-[#E2E2E2] hover:bg-[#2A2A2A] hover:text-[#FFFFFF] transition-colors duration-150"
                    >
                        {committee.status === 'active' ? 'Desactivar' : 'Activar'}
                    </button>
                    <button
                        type="button"
                        onClick={() => setEdit((v) => !v)}
                        className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-3.5 py-1.5 min-h-[36px] text-[13px] font-medium text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                    >
                        {edit ? 'Cancelar' : 'Editar'}
                    </button>
                </div>
            </header>

            {/* Contenido principal */}
            <div className="p-8 max-w-4xl w-full mx-auto flex flex-col gap-6">
                {/* Metadatos principales */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-5 flex flex-wrap items-center gap-2.5 text-[12px]">
                    {committee.kind_name && (
                        <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-1 font-medium text-[#E2E2E2]">
                            {committee.kind_name}
                        </span>
                    )}
                    <span className="rounded-[4px] bg-[#0E0E0E] border border-[#474747] px-2.5 py-1 font-mono text-[#C6C6C6] tabular-nums">
                        {committee.period}
                    </span>
                    <span
                        className={`rounded-[4px] border px-2.5 py-1 font-medium ${committee.status === 'active'
                                ? 'bg-[#FFFFFF]/10 border-[#FFFFFF]/30 text-[#FFFFFF]'
                                : 'bg-[#2A2A2A] border-[#474747] text-[#919191]'
                            }`}
                    >
                        {committee.status}
                    </span>
                </div>

                {/* Formulario de edición */}
                {edit && (
                    <form
                        onSubmit={saveEdit}
                        className="rounded-[12px] glass-surface border border-[#474747] p-6 flex flex-col gap-5"
                    >
                        <h2 className="text-[16px] font-semibold text-[#FFFFFF]">
                            Editar comité
                        </h2>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <label className="flex flex-col gap-1.5">
                                <span className="text-[12px] font-medium text-[#E2E2E2]">
                                    Tipo
                                </span>
                                <select
                                    value={kindId}
                                    onChange={(e) => setKindId(e.target.value)}
                                    className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                                >
                                    {kinds.map((k) => (
                                        <option key={k.id} value={k.id}>
                                            {k.name}
                                        </option>
                                    ))}
                                </select>
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="text-[12px] font-medium text-[#E2E2E2]">
                                    Nombre
                                </span>
                                <input
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    required
                                    className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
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
                                    className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                                />
                            </label>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <label className="flex flex-col gap-1.5">
                                <span className="text-[12px] font-medium text-[#E2E2E2]">
                                    Inicio
                                </span>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                                />
                            </label>

                            <label className="flex flex-col gap-1.5">
                                <span className="text-[12px] font-medium text-[#E2E2E2]">
                                    Fin
                                </span>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                                />
                            </label>
                        </div>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Notas
                            </span>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                rows={3}
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-3 text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>

                        <div className="flex justify-end pt-2 border-t border-[#474747]">
                            <button
                                type="submit"
                                disabled={busy}
                                className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2 min-h-[40px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                            >
                                Guardar
                            </button>
                        </div>
                    </form>
                )}

                {error && (
                    <div
                        role="alert"
                        className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                    >
                        {error}
                    </div>
                )}

                {/* Miembros */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] p-6 flex flex-col gap-5">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[16px] font-semibold text-[#FFFFFF]">
                            Miembros
                        </h2>
                        <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                            {members.length}
                        </span>
                    </div>

                    <ul className="divide-y divide-[#474747] rounded-[8px] bg-[#0E0E0E] border border-[#474747]">
                        {members.map((m) => (
                            <li
                                key={m.person_id}
                                className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-[#1F1F1F] transition-colors duration-150"
                            >
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                    <span className="text-[14px] font-medium text-[#FFFFFF]">
                                        {m.person_name ?? m.person_id}
                                    </span>
                                    {m.role && (
                                        <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 text-[11px] font-medium text-[#C6C6C6]">
                                            {m.role}
                                        </span>
                                    )}
                                    {m.joined_at && (
                                        <span className="font-mono text-[11px] text-[#919191] tabular-nums">
                                            desde {m.joined_at}
                                        </span>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => removeMember(m.person_id)}
                                    className="shrink-0 rounded-[8px] bg-[#93000A]/50 border border-[#FFB4AB]/40 px-3 py-1 text-[12px] font-medium text-[#FFDAD6] hover:bg-[#93000A] transition-colors duration-150"
                                >
                                    Quitar
                                </button>
                            </li>
                        ))}
                        {members.length === 0 && (
                            <li className="px-4 py-6 text-center text-[13px] text-[#919191]">
                                Sin miembros
                            </li>
                        )}
                    </ul>

                    {/* Agregar miembro */}
                    <form
                        onSubmit={addMember}
                        className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#474747]"
                    >
                        <select
                            value={newPersonId}
                            onChange={(e) => setNewPersonId(e.target.value)}
                            required
                            className="flex-1 min-w-[200px] rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        >
                            <option value="">— Persona —</option>
                            {people.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.full_name}
                                </option>
                            ))}
                        </select>

                        <input
                            placeholder="Rol (opcional)"
                            value={newRole}
                            onChange={(e) => setNewRole(e.target.value)}
                            className="w-full sm:w-52 rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        />

                        <button
                            type="submit"
                            disabled={busy}
                            className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2.5 min-h-[42px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                        >
                            Agregar
                        </button>
                    </form>
                </div>
            </div>
        </section>
    );
}