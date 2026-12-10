'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { loansService } from '@/services/loans';
import type { Loan, LoanStatus } from '@/types/loan';

const STATUS_OPTIONS: { value: LoanStatus | ''; label: string }[] = [
    { value: '', label: 'Todos' },
    { value: 'active', label: 'Activos' },
    { value: 'returned', label: 'Devueltos' },
    { value: 'cancelled', label: 'Cancelados' },
];

export default function LoansPage() {
    const [loans, setLoans] = useState<Loan[]>([]);
    const [status, setStatus] = useState<LoanStatus | ''>('');
    const [overdue, setOverdue] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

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
            setLoans(
                await loansService.list({
                    status: status || undefined,
                    overdue: overdue || undefined,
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
    }, [status, overdue]);

    async function handleReturn(id: string) {
        const notes =
            window.prompt('Notas de devolución (opcional):') ?? undefined;
        try {
            await loansService.returnLoan(id, notes);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error al devolver');
        }
    }

    async function handleCancel(id: string) {
        const reason = window.prompt('Motivo de cancelación:');
        if (!reason) return;
        try {
            await loansService.cancel(id, reason);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error al cancelar');
        }
    }

    return (
        <section className="flex-1 flex flex-col">
            {/* Barra superior fija con Glassmorphism Acromático */}
            <header className="sticky top-0 z-20 glass-surface border-b border-[#474747] px-8 py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <h1 className="text-[24px] font-semibold tracking-tight text-[#FFFFFF]">
                        Préstamos
                    </h1>
                    <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                        {loans.length}
                    </span>
                </div>
                <span className="font-mono text-[12px] text-[#919191]">/loans</span>
            </header>

            {/* Contenido principal */}
            <div className="p-8 max-w-5xl w-full mx-auto flex flex-col gap-6">
                {/* Filtros: Cápsula deslizante de Estado + Checkbox Solo vencidos */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div
                        role="tablist"
                        aria-label="Estado de préstamos"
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

                    <label className="inline-flex items-center gap-2.5 rounded-[8px] bg-[#1B1B1B] border border-[#474747] px-4 py-2 min-h-[40px] text-[13px] font-medium text-[#E2E2E2] cursor-pointer hover:bg-[#2A2A2A] transition-colors duration-150 select-none">
                        <input
                            type="checkbox"
                            checked={overdue}
                            onChange={(e) => setOverdue(e.target.checked)}
                            className="h-4 w-4 rounded-[4px] border-[#474747] bg-[#0E0E0E] text-[#FFFFFF] focus:ring-[#FFFFFF] focus:ring-offset-0"
                        />
                        <span>Solo vencidos</span>
                    </label>
                </div>

                {/* Estado de carga y error */}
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

                {/* Tabla de préstamos */}
                <div className="rounded-[12px] bg-[#1B1B1B] border border-[#474747] overflow-hidden">
                    <table className="w-full border-collapse text-left">
                        <thead>
                            <tr className="border-b border-[#474747] bg-[#0E0E0E]">
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Documento
                                </th>
                                <th className="px-5 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                    Prestado a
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
                            {loans.map((l) => (
                                <tr
                                    key={l.id}
                                    className="transition-colors duration-150 hover:bg-[#2A2A2A]"
                                >
                                    <td className="px-5 py-3.5">
                                        <Link
                                            href={`/documents/${l.document_id}`}
                                            className="font-mono text-[12px] text-[#FFFFFF] hover:underline underline-offset-4"
                                        >
                                            {l.document_code ?? l.document_id}
                                        </Link>
                                        {l.document_title && (
                                            <div className="mt-0.5 text-[13px] text-[#C6C6C6]">
                                                {l.document_title}
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-5 py-3.5 text-[14px] text-[#E2E2E2]">
                                        {l.borrower_name ?? l.borrower_person_id}
                                    </td>
                                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                                        {new Date(l.due_at).toLocaleString()}
                                    </td>
                                    <td className="px-5 py-3.5">
                                        <span className="inline-flex items-center rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2.5 py-0.5 text-[12px] font-medium text-[#C6C6C6]">
                                            {l.display_status}
                                        </span>
                                    </td>
                                    <td className="px-5 py-3.5 text-right">
                                        {l.status === 'active' && (
                                            <div className="inline-flex items-center justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleReturn(l.id)}
                                                    className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-3.5 py-1.5 min-h-[34px] text-[12px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4]"
                                                >
                                                    Devolver
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleCancel(l.id)}
                                                    className="inline-flex items-center justify-center rounded-[8px] bg-[#0E0E0E] border border-[#474747] text-[#C6C6C6] px-3.5 py-1.5 min-h-[34px] text-[12px] font-medium transition-colors duration-150 hover:text-[#FFFFFF] hover:bg-[#2A2A2A]"
                                                >
                                                    Cancelar
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {!loading && loans.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={5}
                                        className="px-5 py-8 text-center text-[13px] text-[#919191]"
                                    >
                                        Sin préstamos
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