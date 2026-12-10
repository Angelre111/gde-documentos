'use client';

import { useEffect, useState } from 'react';
import { documentAttachmentsApi } from '@/services/document-attachments';
import type { DocumentAttachment } from '@/types/document-attachment';

const MAX_BYTES = 10 * 1024 * 1024;

interface Props {
    documentId: string;
}

export function AttachmentsSection({ documentId }: Props) {
    const [items, setItems] = useState<DocumentAttachment[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    async function load() {
        try {
            setItems(await documentAttachmentsApi.list(documentId));
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    useEffect(() => {
        load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [documentId]);

    async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        if (file.size > MAX_BYTES) {
            setError(`Máximo ${MAX_BYTES / 1024 / 1024} MB`);
            return;
        }
        setBusy(true);
        setError(null);
        try {
            await documentAttachmentsApi.upload(documentId, file);
            await load();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Error al subir');
        } finally {
            setBusy(false);
        }
    }

    async function handleDelete(id: string) {
        if (!confirm('¿Eliminar este adjunto?')) return;
        try {
            await documentAttachmentsApi.remove(id);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    return (
        <section className="flex flex-col gap-5">
            {/* Encabezado y botón estilizado de subida */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                    <h2 className="text-[16px] font-semibold text-[#FFFFFF]">Adjuntos</h2>
                    <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[12px] text-[#C6C6C6] tabular-nums">
                        {items.length}
                    </span>
                    <span className="font-mono text-[11px] text-[#919191]">
                        Máx. {MAX_BYTES / 1024 / 1024} MB
                    </span>
                </div>

                <label
                    className={`btn-shimmer inline-flex items-center justify-center rounded-[8px] px-4 py-2 min-h-[38px] text-[13px] font-semibold transition-colors duration-150 ${busy
                            ? 'bg-[#2A2A2A] text-[#919191] cursor-not-allowed'
                            : 'bg-[#FFFFFF] text-[#1B1B1B] hover:bg-[#D4D4D4] cursor-pointer'
                        }`}
                >
                    <span>{busy ? 'Subiendo…' : 'Subir archivo'}</span>
                    <input
                        type="file"
                        onChange={handleUpload}
                        disabled={busy}
                        className="sr-only"
                    />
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

            {/* Lista de archivos adjuntos */}
            <ul className="divide-y divide-[#474747] rounded-[10px] bg-[#0E0E0E] border border-[#474747] overflow-hidden">
                {items.map((a) => (
                    <li
                        key={a.id}
                        className="px-4 py-3 flex items-center justify-between gap-4 hover:bg-[#1F1F1F] transition-colors duration-150"
                    >
                        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                            <a
                                href={documentAttachmentsApi.downloadUrl(a.id)}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[14px] font-medium text-[#FFFFFF] hover:underline underline-offset-4 truncate"
                            >
                                {a.file_name}
                            </a>
                            <span className="rounded-[4px] bg-[#2A2A2A] border border-[#474747] px-2 py-0.5 font-mono text-[11px] text-[#C6C6C6]">
                                {a.mime_type}
                            </span>
                            <span className="font-mono text-[11px] text-[#919191] tabular-nums">
                                {formatBytes(a.size_bytes)}
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={() => handleDelete(a.id)}
                            className="shrink-0 rounded-[8px] bg-[#93000A]/50 border border-[#FFB4AB]/40 px-3 py-1 text-[12px] font-medium text-[#FFDAD6] hover:bg-[#93000A] transition-colors duration-150"
                        >
                            Eliminar
                        </button>
                    </li>
                ))}
                {items.length === 0 && (
                    <li className="px-4 py-6 text-center text-[13px] text-[#919191]">
                        Sin adjuntos
                    </li>
                )}
            </ul>
        </section>
    );
}

function formatBytes(n: number): string {
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / 1024 / 1024).toFixed(2)} MB`;
}