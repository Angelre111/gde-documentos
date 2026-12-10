'use client';

import { useEffect, useState } from 'react';
import { documentVersionsApi } from '@/services/document-versions';
import type { DocumentVersion } from '@/types/document-version';

interface Props {
    documentId: string;
    currentTitle: string;
    currentBodyMd: string | null;
    onChange?: () => void;
}

export function VersionsSection({
    documentId,
    currentTitle,
    currentBodyMd,
    onChange,
}: Props) {
    const [versions, setVersions] = useState<DocumentVersion[]>([]);
    const [showForm, setShowForm] = useState(false);
    const [title, setTitle] = useState(currentTitle);
    const [bodyMd, setBodyMd] = useState(currentBodyMd ?? '');
    const [changeSummary, setChangeSummary] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function load() {
        try {
            setVersions(await documentVersionsApi.list(documentId));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [documentId]);

    function openForm() {
        setTitle(currentTitle);
        setBodyMd(currentBodyMd ?? '');
        setChangeSummary('');
        setError(null);
        setShowForm(true);
    }

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setBusy(true);
        try {
            await documentVersionsApi.create(documentId, {
                title,
                body_md: bodyMd || null,
                change_summary: changeSummary || null,
            });
            setShowForm(false);
            await load();
            onChange?.();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error');
        } finally {
            setBusy(false);
        }
    }

    const hasChanges =
        title !== currentTitle || bodyMd !== (currentBodyMd ?? '');

    return (
        <section className="flex flex-col gap-5">
            {/* Encabezado de sección */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-semibold text-[#FFFFFF]">
                        Historial de versiones
                    </h2>
                    <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                        {versions.length}
                    </span>
                </div>

                {!showForm && (
                    <button
                        type="button"
                        onClick={openForm}
                        className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-4 py-2 min-h-[38px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFFFFF]"
                    >
                        Nueva versión
                    </button>
                )}
            </div>

            {/* Formulario de nueva versión */}
            {showForm && (
                <form
                    onSubmit={submit}
                    className="rounded-[12px] glass-surface border border-[#474747] p-5 flex flex-col gap-4"
                >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Título
                            </span>
                            <input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>

                        <label className="flex flex-col gap-1.5">
                            <span className="text-[12px] font-medium text-[#E2E2E2]">
                                Resumen del cambio
                            </span>
                            <input
                                value={changeSummary}
                                onChange={(e) => setChangeSummary(e.target.value)}
                                placeholder="Opcional"
                                className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-2.5 min-h-[42px] text-[14px] text-[#E2E2E2] placeholder:text-[#919191] transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                            />
                        </label>
                    </div>

                    <label className="flex flex-col gap-1.5">
                        <span className="text-[12px] font-medium text-[#E2E2E2]">
                            Contenido (Markdown)
                        </span>
                        <textarea
                            value={bodyMd}
                            onChange={(e) => setBodyMd(e.target.value)}
                            rows={6}
                            className="w-full rounded-[8px] bg-[#0E0E0E] border border-[#474747] px-4 py-3 font-mono text-[13px] text-[#E2E2E2] leading-relaxed transition-colors duration-150 focus:border-[#FFFFFF] focus:ring-1 focus:ring-[#FFFFFF] focus:outline-none"
                        />
                    </label>

                    {!hasChanges && (
                        <p className="text-[12px] text-[#919191]">
                            Modificá el título o el contenido para crear una versión.
                        </p>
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
                            disabled={busy || !hasChanges}
                            className="btn-shimmer inline-flex items-center justify-center rounded-[8px] bg-[#FFFFFF] text-[#1B1B1B] px-5 py-2 min-h-[40px] text-[13px] font-semibold transition-colors duration-150 hover:bg-[#D4D4D4] disabled:bg-[#2A2A2A] disabled:text-[#919191] disabled:cursor-not-allowed"
                        >
                            {busy ? 'Guardando…' : 'Guardar versión'}
                        </button>
                    </div>
                </form>
            )}

            {/* Tabla de versiones */}
            <div className="rounded-[12px] bg-[#0E0E0E] border border-[#474747] overflow-hidden">
                <table className="w-full border-collapse text-left">
                    <thead>
                        <tr className="border-b border-[#474747] bg-[#1B1B1B]">
                            <th className="px-4 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                #
                            </th>
                            <th className="px-4 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                Título
                            </th>
                            <th className="px-4 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                Resumen
                            </th>
                            <th className="px-4 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                Fecha
                            </th>
                            <th className="px-4 py-3 text-[12px] font-medium text-[#C6C6C6]">
                                Autor
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[#474747]">
                        {versions.map((v) => (
                            <tr
                                key={v.id}
                                className="transition-colors duration-150 hover:bg-[#1F1F1F]"
                            >
                                <td className="px-4 py-3 font-mono text-[12px] text-[#FFFFFF] tabular-nums">
                                    v{v.version_number}
                                </td>
                                <td className="px-4 py-3 text-[13px] font-medium text-[#E2E2E2]">
                                    {v.title}
                                </td>
                                <td className="px-4 py-3 text-[13px] text-[#C6C6C6]">
                                    {v.change_summary ?? '—'}
                                </td>
                                <td className="px-4 py-3 font-mono text-[12px] text-[#919191] tabular-nums">
                                    {new Date(v.created_at).toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-[12px] text-[#C6C6C6]">
                                    {v.created_by_email ?? '—'}
                                </td>
                            </tr>
                        ))}
                        {versions.length === 0 && (
                            <tr>
                                <td
                                    colSpan={5}
                                    className="px-4 py-6 text-center text-[13px] text-[#919191]"
                                >
                                    Sin versiones registradas
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}