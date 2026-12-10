'use client';

import { useEffect, useState } from 'react';
import { loansService } from '@/services/loans';
import { catalogsApi } from '@/services/catalogs';
import type { Loan } from '@/types/loan';

interface Props {
    documentId: string;
    /** 'no_exit' | 'internal' | ... — si no lo tenés, pasá '' */
    confidentiality: string;
    /** Se llama cuando cambia el estado del doc por préstamo/devolución/cancelación */
    onChange?: () => void;
}

type PersonOption = { id: string; full_name: string };

export function LoanSection({ documentId, confidentiality, onChange }: Props) {
    const [activeLoan, setActiveLoan] = useState<Loan | null>(null);
    const [people, setPeople] = useState<PersonOption[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [borrowerId, setBorrowerId] = useState('');
    const [dueAt, setDueAt] = useState('');
    const [authNote, setAuthNote] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function loadActive() {
        const list = await loansService.list({
            document_id: documentId,
            status: 'active',
        });
        setActiveLoan(list[0] ?? null);
    }

    useEffect(() => {
        loadActive().catch(() => { });
        catalogsApi
            .people()
            .then((r) => setPeople(r.data))
            .catch(() => { });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [documentId]);

    async function submitLoan(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            await loansService.create({
                document_id: documentId,
                borrower_person_id: borrowerId,
                due_at: new Date(dueAt).toISOString(),
                authorization_note: confidentiality === 'no_exit' ? authNote : null,
            });
            setShowForm(false);
            setBorrowerId('');
            setDueAt('');
            setAuthNote('');
            await loadActive();
            onChange?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al prestar');
        } finally {
            setBusy(false);
        }
    }

    async function handleReturn() {
        if (!activeLoan) return;
        const notes =
            window.prompt('Notas de devolución (opcional):') ?? undefined;
        try {
            await loansService.returnLoan(activeLoan.id, notes);
            await loadActive();
            onChange?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al devolver');
        }
    }

    async function handleCancel() {
        if (!activeLoan) return;
        const reason = window.prompt('Motivo de cancelación:');
        if (!reason) return;
        try {
            await loansService.cancel(activeLoan.id, reason);
            await loadActive();
            onChange?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al cancelar');
        }
    }

    return (
        <section className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-4">
                <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Préstamo</h2>
                {!activeLoan && !showForm && (
                    <button
                        type="button"
                        onClick={() => setShowForm(true)}
                        className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-4 py-2 min-h-[38px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                    >
                        Prestar
                    </button>
                )}
            </div>

            {activeLoan ? (
                <div className="rounded-[10px] bg-[#0E0E0E] border border-[#474747] p-5 flex flex-col gap-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
                        <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-medium text-[#919191] uppercase tracking-wider">
                                Prestado a
                            </span>
                            <span className="text-[14px] font-medium text-[#FFFFFF]">
                                {activeLoan.borrower_name ?? activeLoan.borrower_person_id}
                            </span>
                        </div>

                        <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-medium text-[#919191] uppercase tracking-wider">
                                Estado
                            </span>
                            <span>
                                <span className="inline-flex items-center rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-0.5 text-[12px] font-medium text-[#E2E2E2]">
                                    {activeLoan.display_status}
                                </span>
                            </span>
                        </div>

                        <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-medium text-[#919191] uppercase tracking-wider">
                                Desde
                            </span>
                            <span className="font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                {new Date(activeLoan.loaned_at).toLocaleString()}
                            </span>
                        </div>

                        <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-medium text-[#919191] uppercase tracking-wider">
                                Vence
                            </span>
                            <span className="font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                {new Date(activeLoan.due_at).toLocaleString()}
                            </span>
                        </div>
                    </div>

                    {activeLoan.authorization_note && (
                        <div className="pt-3 border-t border-[#474747] flex flex-col gap-1">
                            <span className="text-[11px] font-medium text-[#919191] uppercase tracking-wider">
                                Autorización
                            </span>
                            <p className="text-[13px] text-[#E2E2E2]">
                                {activeLoan.authorization_note}
                            </p>
                        </div>
                    )}

                    {error && (
                        <div
                            role="alert"
                            className="rounded-[8px] bg-[#93000A] border border-[#FFB4AB] px-4 py-3 text-[13px] text-[#FFDAD6]"
                        >
                            {error}
                        </div>
                    )}

                    <div className="flex items-center gap-2 pt-3 border-t border-[#474747]">
                        <button
                            type="button"
                            onClick={handleReturn}
                            className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-4 py-2 min-h-[38px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4]"
                        >
                            Devolver
                        </button>
                        <button
                            type="button"
                            onClick={handleCancel}
                            className="inline-flex items-center justify-center rounded-[8px] bg-[#1B1B1B] border border-[#474747] text-[#C6C6C6] px-4 py-2 min-h-[38px] text-[13px] font-medium transition-colors duration-150 hover:text-[#FFFFFF] hover:bg-[#2A2A2A]"
                        >
                            Cancelar
                        </button>
                    </div>
                </div>
            ) : !showForm ? (
                <p className="text-[13px] text-[#919191]">
                    Este documento no tiene un préstamo activo actualmente.
                </p>
            ) : (
                <form
                    onSubmit={submitLoan}
                    className="rounded-[10px] bg-[#0E0E0E] border border-[#474747] p-5 flex flex-col gap-4"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Persona
                            </span>
                            <select
                                value={borrowerId}
                                onChange={(e) => setBorrowerId(e.target.value)}
                                required
                                className="w-full rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            >
                                <option value="">Seleccionar…</option>
                                {people.map((p) => (
                                    <option key={p.id} value={p.id}>
                                        {p.full_name}
                                    </option>
                                ))}
                            </select>
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Vence
                            </span>
                            <input
                                type="datetime-local"
                                value={dueAt}
                                onChange={(e) => setDueAt(e.target.value)}
                                required
                                className="w-full rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2.5 min-h-[42px] font-mono text-[13px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>
                    </div>

                    {confidentiality === 'no_exit' && (
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Autorización (obligatoria)
                            </span>
                            <textarea
                                value={authNote}
                                onChange={(e) => setAuthNote(e.target.value)}
                                required
                                rows={3}
                                className="w-full rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-3 text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>
                    )}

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
                            onClick={() => setShowForm(false)}
                            className="rounded-[8px] bg-[#1B1B1B] border border-[#474747] text-[#C6C6C6] px-4 py-2 min-h-[40px] text-[13px] font-medium hover:text-[#FFFFFF] hover:bg-[#2A2A2A] transition-colors duration-150"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={busy}
                            className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2 min-h-[40px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                        >
                            {busy ? 'Presta…' : 'Confirmar'}
                        </button>
                    </div>
                </form>
            )}
        </section>
    );
}