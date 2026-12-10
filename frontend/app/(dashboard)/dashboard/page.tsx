'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { dashboardApi } from '@/services/dashboard';
import type { DashboardSummary } from '@/types/dashboard';

function pct(value: number, total: number): number {
    if (!total || total <= 0) return 0;
    return Math.round((value / total) * 100);
}

export default function DashboardPage() {
    const [data, setData] = useState<DashboardSummary | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        dashboardApi
            .summary()
            .then((r) => setData(r.data))
            .catch((e) => setError(e instanceof Error ? e.message : 'Error'));
    }, []);

    if (error) {
        return (
            <div className="p-6 md:p-8 max-w-7xl mx-auto w-full">
                <div
                    role="alert"
                    className="rounded-xl border border-[#FFB4AB]/40 bg-[#93000A]/20 px-5 py-4 text-sm text-[#FFB4AB] flex items-center justify-between gap-4"
                >
                    <div className="flex items-center gap-3">
                        <span className="h-2 w-2 rounded-full bg-[#FFB4AB] shrink-0" />
                        <p className="font-medium">{error}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="shrink-0 rounded-lg border border-[#FFB4AB]/40 px-3 py-1.5 text-xs font-medium text-[#FFB4AB] hover:bg-[#FFB4AB]/10 transition-colors"
                    >
                        Reintentar
                    </button>
                </div>
            </div>
        );
    }

    if (!data) {
        return (
            <div className="flex flex-col min-h-screen">
                <header className="glass-surface sticky top-0 z-20 border-b border-[#474747] px-6 md:px-8 py-4">
                    <div className="max-w-7xl mx-auto flex items-center justify-between">
                        <div className="space-y-1.5">
                            <div className="h-3 w-28 rounded bg-[#2A2A2A] animate-pulse" />
                            <div className="h-7 w-24 rounded bg-[#2A2A2A] animate-pulse" />
                        </div>
                        <div className="h-9 w-36 rounded-lg bg-[#2A2A2A] animate-pulse" />
                    </div>
                </header>
                <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {[0, 1, 2, 3].map((i) => (
                            <div
                                key={i}
                                className="h-32 rounded-xl border border-[#474747]/70 bg-[#1B1B1B] animate-pulse"
                            />
                        ))}
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-7 h-80 rounded-xl border border-[#474747]/70 bg-[#1B1B1B] animate-pulse" />
                        <div className="lg:col-span-5 h-80 rounded-xl border border-[#474747]/70 bg-[#1B1B1B] animate-pulse" />
                    </div>
                    <p className="text-xs font-mono text-[#919191]">Cargando…</p>
                </div>
            </div>
        );
    }

    // --- Cálculos para visualizaciones ---
    const docTotal = data.documents.total;
    const docSegments = [
        { key: 'archived', label: 'Archivados', value: data.documents.archived, color: '#FFFFFF' },
        { key: 'pending_archive', label: 'Pendientes de archivar', value: data.documents.pending_archive, color: '#C6C6C6' },
        { key: 'loaned', label: 'En préstamo', value: data.documents.loaned, color: '#919191' },
        { key: 'no_exit', label: 'No sale', value: data.documents.no_exit, color: '#636363' },
        { key: 'retired', label: 'Retirados', value: data.documents.retired, color: '#3B3B3B' },
        { key: 'missing', label: 'Extraviados', value: data.documents.missing, color: '#FFB4AB' },
    ];

    // Donut SVG de Documentos (r = 62 -> circunferencia ≈ 389.56)
    const docRadius = 62;
    const docCirc = 2 * Math.PI * docRadius;
    const docSum = docSegments.reduce((acc, s) => acc + s.value, 0) || 1;
    let docOffset = 0;

    // Préstamos
    const loansMax = Math.max(data.loans.active, data.loans.due_in_7_days, data.loans.overdue, 1);
    const loanBars = [
        { label: 'Activos', value: data.loans.active, color: '#FFFFFF', alert: false },
        { label: 'Vencen en 7 días', value: data.loans.due_in_7_days, color: '#C6C6C6', alert: false },
        { label: 'Vencidos', value: data.loans.overdue, color: '#FFB4AB', alert: data.loans.overdue > 0 },
    ];

    // Bandeja
    const intakeTotal = data.intake.received + data.intake.in_progress + data.intake.overdue;
    const intakeMax = Math.max(data.intake.received, data.intake.in_progress, data.intake.overdue, 1);
    const intakeBars = [
        { label: 'Recibidos', value: data.intake.received, color: '#FFFFFF' },
        { label: 'En proceso', value: data.intake.in_progress, color: '#919191' },
        { label: 'Vencidos', value: data.intake.overdue, color: '#FFB4AB' },
    ];

    // Comités (Donut r = 46 -> circunferencia ≈ 289.03)
    const commTotal = data.committees.active + data.committees.inactive;
    const commRadius = 46;
    const commCirc = 2 * Math.PI * commRadius;
    const commActivePct = pct(data.committees.active, commTotal);
    const commActiveDash = commTotal > 0 ? (data.committees.active / commTotal) * commCirc : 0;

    return (
        <div className="flex flex-col min-h-screen">
            {/* Encabezado fijo con Glassmorphism Acromático */}
            <header className="glass-surface sticky top-0 z-20 border-b border-[#474747] px-6 md:px-8 py-4">
                <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#919191]">
                            Resumen operativo
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight text-[#FFFFFF]">
                            Panel
                        </h1>
                    </div>

                    <div className="flex items-center gap-3">
                        <Link
                            href="/intake"
                            className="rounded-lg border border-[#474747] bg-[#1B1B1B]/80 px-3.5 py-2 text-xs font-medium text-[#E2E2E2] hover:border-[#919191] hover:text-[#FFFFFF] transition-colors"
                        >
                            Abrir bandeja
                        </Link>
                        <Link
                            href="/documents"
                            className="btn-shimmer rounded-lg bg-[#FFFFFF] px-4 py-2 text-xs font-semibold text-[#131313] hover:bg-[#E2E2E2] transition-colors"
                        >
                            Ver documentos →
                        </Link>
                    </div>
                </div>
            </header>

            <div className="p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
                {/* Fila superior: 4 Tarjetas KPI ejecutivas */}
                <section
                    aria-label="Indicadores principales"
                    className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
                >
                    {/* KPI Documentos */}
                    <div className="group rounded-xl border border-[#474747] bg-[#1B1B1B] p-5 flex flex-col justify-between gap-4 hover:border-[#919191] transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#919191]">Acervo documental</span>
                            <span className="font-mono text-[11px] text-[#C6C6C6] border border-[#474747] rounded px-1.5 py-0.5 tabular-nums">
                                {pct(data.documents.archived, docTotal)}% arch.
                            </span>
                        </div>
                        <div>
                            <p className="text-3xl font-semibold tracking-tight text-[#FFFFFF] tabular-nums">
                                {docTotal.toLocaleString('es-ES')}
                            </p>
                            <p className="mt-1 text-xs text-[#919191] tabular-nums">
                                {data.documents.pending_archive} pendientes · {data.documents.loaned} en préstamo
                            </p>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#2A2A2A] overflow-hidden">
                            <div
                                className="h-full bg-[#FFFFFF] transition-all duration-500"
                                style={{ width: `${pct(data.documents.archived, docTotal)}%` }}
                            />
                        </div>
                    </div>

                    {/* KPI Préstamos */}
                    <div className="group rounded-xl border border-[#474747] bg-[#1B1B1B] p-5 flex flex-col justify-between gap-4 hover:border-[#919191] transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#919191]">Préstamos activos</span>
                            {data.loans.overdue > 0 ? (
                                <span className="font-mono text-[11px] text-[#FFB4AB] border border-[#FFB4AB]/40 bg-[#93000A]/25 rounded px-1.5 py-0.5 tabular-nums">
                                    {data.loans.overdue} vencidos
                                </span>
                            ) : (
                                <span className="font-mono text-[11px] text-[#C6C6C6] border border-[#474747] rounded px-1.5 py-0.5">
                                    Al día
                                </span>
                            )}
                        </div>
                        <div>
                            <p className="text-3xl font-semibold tracking-tight text-[#FFFFFF] tabular-nums">
                                {data.loans.active.toLocaleString('es-ES')}
                            </p>
                            <p className="mt-1 text-xs text-[#919191] tabular-nums">
                                {data.loans.due_in_7_days} vencen en los próximos 7 días
                            </p>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#2A2A2A] overflow-hidden flex">
                            <div
                                className="h-full bg-[#FFFFFF]"
                                style={{ width: `${pct(data.loans.active, data.loans.active + data.loans.overdue || 1)}%` }}
                            />
                            {data.loans.overdue > 0 && (
                                <div
                                    className="h-full bg-[#FFB4AB]"
                                    style={{ width: `${pct(data.loans.overdue, data.loans.active + data.loans.overdue || 1)}%` }}
                                />
                            )}
                        </div>
                    </div>

                    {/* KPI Bandeja */}
                    <div className="group rounded-xl border border-[#474747] bg-[#1B1B1B] p-5 flex flex-col justify-between gap-4 hover:border-[#919191] transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#919191]">Bandeja de entrada</span>
                            {data.intake.overdue > 0 ? (
                                <span className="font-mono text-[11px] text-[#FFB4AB] border border-[#FFB4AB]/40 bg-[#93000A]/25 rounded px-1.5 py-0.5 tabular-nums">
                                    {data.intake.overdue} vencidos
                                </span>
                            ) : (
                                <span className="font-mono text-[11px] text-[#C6C6C6] border border-[#474747] rounded px-1.5 py-0.5 tabular-nums">
                                    {data.intake.received} nuevos
                                </span>
                            )}
                        </div>
                        <div>
                            <p className="text-3xl font-semibold tracking-tight text-[#FFFFFF] tabular-nums">
                                {intakeTotal.toLocaleString('es-ES')}
                            </p>
                            <p className="mt-1 text-xs text-[#919191] tabular-nums">
                                {data.intake.received} recibidos · {data.intake.in_progress} en proceso
                            </p>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#2A2A2A] overflow-hidden flex">
                            <div
                                className="h-full bg-[#FFFFFF]"
                                style={{ width: `${pct(data.intake.received, intakeTotal || 1)}%` }}
                            />
                            <div
                                className="h-full bg-[#919191]"
                                style={{ width: `${pct(data.intake.in_progress, intakeTotal || 1)}%` }}
                            />
                            {data.intake.overdue > 0 && (
                                <div
                                    className="h-full bg-[#FFB4AB]"
                                    style={{ width: `${pct(data.intake.overdue, intakeTotal || 1)}%` }}
                                />
                            )}
                        </div>
                    </div>

                    {/* KPI Comités */}
                    <div className="group rounded-xl border border-[#474747] bg-[#1B1B1B] p-5 flex flex-col justify-between gap-4 hover:border-[#919191] transition-colors">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-[#919191]">Comités activos</span>
                            <span className="font-mono text-[11px] text-[#C6C6C6] border border-[#474747] rounded px-1.5 py-0.5 tabular-nums">
                                {commActivePct}% oper.
                            </span>
                        </div>
                        <div>
                            <p className="text-3xl font-semibold tracking-tight text-[#FFFFFF] tabular-nums">
                                {data.committees.active.toLocaleString('es-ES')}
                            </p>
                            <p className="mt-1 text-xs text-[#919191] tabular-nums">
                                de {commTotal} totales ({data.committees.inactive} inactivos)
                            </p>
                        </div>
                        <div className="h-1 w-full rounded-full bg-[#2A2A2A] overflow-hidden">
                            <div
                                className="h-full bg-[#FFFFFF] transition-all duration-500"
                                style={{ width: `${commActivePct}%` }}
                            />
                        </div>
                    </div>
                </section>

                {/* Grid analítico principal */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* SECCIÓN 1: DOCUMENTOS (7 cols) */}
                    <section className="lg:col-span-7 rounded-xl border border-[#474747] bg-[#1B1B1B] p-6 flex flex-col justify-between gap-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#919191]">
                                    Distribución por estado
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-[#FFFFFF]">
                                    Documentos
                                </h2>
                            </div>
                            <Link
                                href="/documents"
                                className="text-xs font-medium text-[#C6C6C6] hover:text-[#FFFFFF] border border-[#474747] hover:border-[#919191] rounded-lg px-3 py-1.5 transition-colors shrink-0"
                            >
                                Ver documentos →
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                            {/* Gráfico Donut SVG */}
                            <div className="md:col-span-5 flex flex-col items-center justify-center">
                                <div className="relative w-44 h-44 flex items-center justify-center">
                                    <svg
                                        viewBox="0 0 160 160"
                                        className="w-full h-full -rotate-90"
                                        role="img"
                                        aria-label={`Distribución de ${docTotal} documentos`}
                                    >
                                        <circle
                                            cx="80"
                                            cy="80"
                                            r={docRadius}
                                            fill="none"
                                            stroke="#2A2A2A"
                                            strokeWidth="16"
                                        />
                                        {docSegments.map((seg) => {
                                            if (seg.value <= 0) return null;
                                            const dash = (seg.value / docSum) * docCirc;
                                            const strokeDasharray = `${Math.max(dash - 2, 0)} ${docCirc}`;
                                            const strokeDashoffset = -docOffset;
                                            docOffset += dash;
                                            return (
                                                <circle
                                                    key={seg.key}
                                                    cx="80"
                                                    cy="80"
                                                    r={docRadius}
                                                    fill="none"
                                                    stroke={seg.color}
                                                    strokeWidth="16"
                                                    strokeDasharray={strokeDasharray}
                                                    strokeDashoffset={strokeDashoffset}
                                                    strokeLinecap="butt"
                                                />
                                            );
                                        })}
                                    </svg>
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                                        <span className="text-[10px] font-mono uppercase tracking-widest text-[#919191]">
                                            Total
                                        </span>
                                        <span className="text-2xl font-semibold text-[#FFFFFF] tabular-nums">
                                            {docTotal.toLocaleString('es-ES')}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Desglose con barras proporcionales */}
                            <div className="md:col-span-7 space-y-3">
                                {docSegments.map((seg) => {
                                    const ratio = pct(seg.value, docTotal);
                                    const isMissing = seg.key === 'missing' && seg.value > 0;
                                    return (
                                        <div key={seg.key} className="space-y-1">
                                            <div className="flex items-center justify-between text-xs">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <span
                                                        className="h-2.5 w-2.5 rounded-[3px] shrink-0 border border-[#474747]/50"
                                                        style={{ backgroundColor: seg.color }}
                                                    />
                                                    <span className={isMissing ? 'text-[#FFB4AB] font-medium truncate' : 'text-[#E2E2E2] truncate'}>
                                                        {seg.label}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums">
                                                    <span className="text-[#919191] text-[11px]">{ratio}%</span>
                                                    <span className={isMissing ? 'text-[#FFB4AB] font-semibold w-10 text-right' : 'text-[#FFFFFF] font-semibold w-10 text-right'}>
                                                        {seg.value}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="h-1.5 w-full rounded-full bg-[#2A2A2A] overflow-hidden">
                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{
                                                        width: `${ratio}%`,
                                                        backgroundColor: seg.color,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Barra apilada horizontal resumen */}
                        <div className="pt-4 border-t border-[#2A2A2A] flex items-center justify-between gap-4 text-xs text-[#919191]">
                            <span>
                                Total: <strong className="text-[#FFFFFF] font-mono tabular-nums">{data.documents.total}</strong>
                            </span>
                            <span className="font-mono text-[11px] tabular-nums">
                                Extraviados: <strong className={data.documents.missing > 0 ? 'text-[#FFB4AB]' : 'text-[#C6C6C6]'}>{data.documents.missing}</strong>
                            </span>
                        </div>
                    </section>

                    {/* SECCIÓN 2: PRÉSTAMOS (5 cols) */}
                    <section className="lg:col-span-5 rounded-xl border border-[#474747] bg-[#1B1B1B] p-6 flex flex-col justify-between gap-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#919191]">
                                    Control de circulación
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-[#FFFFFF]">
                                    Préstamos
                                </h2>
                            </div>
                            {data.loans.overdue > 0 && (
                                <span className="font-mono text-[11px] text-[#FFB4AB] border border-[#FFB4AB]/40 bg-[#93000A]/20 rounded-md px-2 py-1">
                                    Atención requerida
                                </span>
                            )}
                        </div>

                        {/* Gráfico de barras SVG horizontal */}
                        <div className="space-y-4">
                            <svg
                                viewBox="0 0 360 156"
                                className="w-full h-auto overflow-visible"
                                role="img"
                                aria-label="Gráfico de barras de préstamos"
                            >
                                {/* Líneas guía verticales */}
                                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                                    const x = 116 + t * 204;
                                    return (
                                        <line
                                            key={t}
                                            x1={x}
                                            y1={6}
                                            x2={x}
                                            y2={146}
                                            stroke="#2A2A2A"
                                            strokeWidth="1"
                                            strokeDasharray={t === 0 ? undefined : '3 3'}
                                        />
                                    );
                                })}

                                {loanBars.map((bar, idx) => {
                                    const y = 14 + idx * 46;
                                    const width = Math.max((bar.value / loansMax) * 204, bar.value > 0 ? 6 : 0);
                                    return (
                                        <g key={bar.label}>
                                            <text
                                                x="0"
                                                y={y + 16}
                                                fill={bar.alert ? '#FFB4AB' : '#C6C6C6'}
                                                fontSize="12"
                                                fontWeight={bar.alert ? '600' : '500'}
                                            >
                                                {bar.label}
                                            </text>
                                            <rect
                                                x="116"
                                                y={y}
                                                width="204"
                                                height="22"
                                                rx="6"
                                                fill="#131313"
                                                stroke="#2A2A2A"
                                                strokeWidth="1"
                                            />
                                            {width > 0 && (
                                                <rect
                                                    x="116"
                                                    y={y}
                                                    width={width}
                                                    height="22"
                                                    rx="6"
                                                    fill={bar.color}
                                                />
                                            )}
                                            <text
                                                x="356"
                                                y={y + 16}
                                                textAnchor="end"
                                                fill={bar.alert ? '#FFB4AB' : '#FFFFFF'}
                                                fontSize="13"
                                                fontFamily="monospace"
                                                fontWeight="600"
                                            >
                                                {bar.value}
                                            </text>
                                        </g>
                                    );
                                })}
                            </svg>

                            {/* Tarjetas de lectura rápida */}
                            <div className="grid grid-cols-3 gap-2.5 pt-2">
                                <div className="rounded-lg border border-[#2A2A2A] bg-[#131313] p-3">
                                    <p className="text-[11px] text-[#919191]">Activos</p>
                                    <p className="mt-1 text-lg font-semibold text-[#FFFFFF] font-mono tabular-nums">
                                        {data.loans.active}
                                    </p>
                                </div>
                                <div className="rounded-lg border border-[#2A2A2A] bg-[#131313] p-3">
                                    <p className="text-[11px] text-[#919191]">En 7 días</p>
                                    <p className="mt-1 text-lg font-semibold text-[#C6C6C6] font-mono tabular-nums">
                                        {data.loans.due_in_7_days}
                                    </p>
                                </div>
                                <div
                                    className={
                                        data.loans.overdue > 0
                                            ? 'rounded-lg border border-[#FFB4AB]/40 bg-[#93000A]/15 p-3'
                                            : 'rounded-lg border border-[#2A2A2A] bg-[#131313] p-3'
                                    }
                                >
                                    <p className={data.loans.overdue > 0 ? 'text-[11px] text-[#FFB4AB]' : 'text-[11px] text-[#919191]'}>
                                        Vencidos
                                    </p>
                                    <p
                                        className={
                                            data.loans.overdue > 0
                                                ? 'mt-1 text-lg font-semibold text-[#FFB4AB] font-mono tabular-nums'
                                                : 'mt-1 text-lg font-semibold text-[#FFFFFF] font-mono tabular-nums'
                                        }
                                    >
                                        {data.loans.overdue}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-[#2A2A2A] flex flex-wrap items-center justify-between gap-3 text-xs">
                            <Link
                                href="/loans"
                                className="font-medium text-[#E2E2E2] hover:text-[#FFFFFF] transition-colors"
                            >
                                Ver todos →
                            </Link>
                            <Link
                                href="/loans?overdue=true"
                                className={
                                    data.loans.overdue > 0
                                        ? 'font-medium text-[#FFB4AB] hover:underline'
                                        : 'font-medium text-[#919191] hover:text-[#FFFFFF] transition-colors'
                                }
                            >
                                Ver vencidos →
                            </Link>
                        </div>
                    </section>

                    {/* SECCIÓN 3: BANDEJA (7 cols) */}
                    <section className="lg:col-span-7 rounded-xl border border-[#474747] bg-[#1B1B1B] p-6 flex flex-col justify-between gap-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#919191]">
                                    Flujo de recepción
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-[#FFFFFF]">
                                    Bandeja
                                </h2>
                            </div>
                            <span className="font-mono text-xs text-[#919191] tabular-nums">
                                {intakeTotal} en cola
                            </span>
                        </div>

                        {/* Gráfico de columnas SVG con cuadrícula arquitectónica */}
                        <div className="rounded-lg border border-[#2A2A2A] bg-[#131313] p-4">
                            <svg
                                viewBox="0 0 480 180"
                                className="w-full h-44"
                                role="img"
                                aria-label="Gráfico de barras de bandeja de entrada"
                            >
                                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                                    const y = 20 + (1 - t) * 116;
                                    return (
                                        <line
                                            key={t}
                                            x1="24"
                                            y1={y}
                                            x2="456"
                                            y2={y}
                                            stroke="#2A2A2A"
                                            strokeWidth="1"
                                            strokeDasharray={t === 0 ? undefined : '4 4'}
                                        />
                                    );
                                })}

                                {intakeBars.map((bar, idx) => {
                                    const slotWidth = 144;
                                    const xCenter = 24 + idx * slotWidth + slotWidth / 2;
                                    const barWidth = 56;
                                    const barHeight = Math.max((bar.value / intakeMax) * 116, bar.value > 0 ? 6 : 2);
                                    const y = 136 - barHeight;
                                    const share = pct(bar.value, intakeTotal || 1);

                                    return (
                                        <g key={bar.label}>
                                            <text
                                                x={xCenter}
                                                y={Math.max(y - 8, 12)}
                                                textAnchor="middle"
                                                fill={bar.label === 'Vencidos' && bar.value > 0 ? '#FFB4AB' : '#FFFFFF'}
                                                fontSize="13"
                                                fontFamily="monospace"
                                                fontWeight="600"
                                            >
                                                {bar.value}
                                            </text>
                                            <rect
                                                x={xCenter - barWidth / 2}
                                                y={y}
                                                width={barWidth}
                                                height={barHeight}
                                                rx="6"
                                                fill={bar.color}
                                            />
                                            <text
                                                x={xCenter}
                                                y="156"
                                                textAnchor="middle"
                                                fill="#E2E2E2"
                                                fontSize="12"
                                                fontWeight="500"
                                            >
                                                {bar.label}
                                            </text>
                                            <text
                                                x={xCenter}
                                                y="172"
                                                textAnchor="middle"
                                                fill="#919191"
                                                fontSize="10"
                                                fontFamily="monospace"
                                            >
                                                {share}%
                                            </text>
                                        </g>
                                    );
                                })}
                            </svg>
                        </div>

                        <div className="pt-4 border-t border-[#2A2A2A] flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="flex items-center gap-4 text-[#919191] font-mono tabular-nums">
                                <span>Recibidos: <strong className="text-[#FFFFFF]">{data.intake.received}</strong></span>
                                <span>En proceso: <strong className="text-[#C6C6C6]">{data.intake.in_progress}</strong></span>
                                <span>Vencidos: <strong className={data.intake.overdue > 0 ? 'text-[#FFB4AB]' : 'text-[#C6C6C6]'}>{data.intake.overdue}</strong></span>
                            </div>
                            <div className="flex items-center gap-4">
                                <Link
                                    href="/intake"
                                    className="font-medium text-[#E2E2E2] hover:text-[#FFFFFF] transition-colors"
                                >
                                    Abrir bandeja →
                                </Link>
                                <Link
                                    href="/intake?status=received"
                                    className="font-medium text-[#C6C6C6] hover:text-[#FFFFFF] transition-colors"
                                >
                                    Ver recibidos →
                                </Link>
                            </div>
                        </div>
                    </section>

                    {/* SECCIÓN 4: COMITÉS (5 cols) */}
                    <section className="lg:col-span-5 rounded-xl border border-[#474747] bg-[#1B1B1B] p-6 flex flex-col justify-between gap-6">
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <p className="text-[11px] font-mono uppercase tracking-[0.12em] text-[#919191]">
                                    Gobernanza
                                </p>
                                <h2 className="mt-1 text-lg font-semibold text-[#FFFFFF]">
                                    Comités
                                </h2>
                            </div>
                            <span className="font-mono text-xs text-[#919191] tabular-nums">
                                {commTotal} registrados
                            </span>
                        </div>

                        <div className="flex items-center gap-6">
                            {/* Anillo SVG Activos vs Inactivos */}
                            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                                <svg
                                    viewBox="0 0 120 120"
                                    className="w-full h-full -rotate-90"
                                    role="img"
                                    aria-label={`${commActivePct}% de comités activos`}
                                >
                                    <circle
                                        cx="60"
                                        cy="60"
                                        r={commRadius}
                                        fill="none"
                                        stroke="#2A2A2A"
                                        strokeWidth="12"
                                    />
                                    {commActiveDash > 0 && (
                                        <circle
                                            cx="60"
                                            cy="60"
                                            r={commRadius}
                                            fill="none"
                                            stroke="#FFFFFF"
                                            strokeWidth="12"
                                            strokeDasharray={`${commActiveDash} ${commCirc}`}
                                            strokeLinecap="round"
                                        />
                                    )}
                                </svg>
                                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                    <span className="text-xl font-semibold text-[#FFFFFF] font-mono tabular-nums">
                                        {commActivePct}%
                                    </span>
                                    <span className="text-[10px] text-[#919191] uppercase tracking-wider">
                                        activos
                                    </span>
                                </div>
                            </div>

                            {/* Detalle numérico */}
                            <div className="flex-1 space-y-3">
                                <div className="rounded-lg border border-[#2A2A2A] bg-[#131313] px-4 py-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#FFFFFF]" />
                                        <span className="text-xs font-medium text-[#E2E2E2]">Activos</span>
                                    </div>
                                    <span className="text-base font-semibold text-[#FFFFFF] font-mono tabular-nums">
                                        {data.committees.active}
                                    </span>
                                </div>

                                <div className="rounded-lg border border-[#2A2A2A] bg-[#131313] px-4 py-3 flex items-center justify-between">
                                    <div className="flex items-center gap-2.5">
                                        <span className="h-2.5 w-2.5 rounded-full bg-[#474747]" />
                                        <span className="text-xs font-medium text-[#919191]">Inactivos</span>
                                    </div>
                                    <span className="text-base font-semibold text-[#C6C6C6] font-mono tabular-nums">
                                        {data.committees.inactive}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-[#2A2A2A] flex items-center justify-between text-xs">
                            <span className="text-[#919191]">
                                Estado general: <strong className="text-[#E2E2E2]">{data.committees.active > 0 ? 'Operativo' : 'Sin actividad'}</strong>
                            </span>
                            <Link
                                href="/committees"
                                className="font-medium text-[#E2E2E2] hover:text-[#FFFFFF] transition-colors"
                            >
                                Ver comités →
                            </Link>
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}