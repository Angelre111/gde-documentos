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

    useEffect(() => { load(); }, [q, showInactive]);

    async function createNew(e: React.FormEvent) {
        e.preventDefault();
        if (!name.trim()) return;
        setBusy(true); setError(null);
        try {
            await catalogsApi.createDocumentType({
                name: name.trim(),
                description: description.trim() || null,
                sort_order: Number(sortOrder) || 0,
            });
            setName(''); setDescription(''); setSortOrder('0'); setShowNew(false);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally { setBusy(false); }
    }

    function startEdit(t: DocumentType) {
        setEditingId(t.id);
        setEditName(t.name);
        setEditDescription(t.description ?? '');
        setEditSortOrder(String(t.sort_order));
    }

    async function saveEdit(id: string) {
        if (!editName.trim()) return;
        setBusy(true); setError(null);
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
        } finally { setBusy(false); }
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

    return (
        <div>
            <h1>Tipos de documento</h1>

            <div>
                <input placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} />
                <label>
                    <input type="checkbox" checked={showInactive}
                        onChange={e => setShowInactive(e.target.checked)} />
                    Mostrar inactivos
                </label>
                <button onClick={() => setShowNew(v => !v)}>
                    {showNew ? 'Cancelar' : 'Nuevo tipo'}
                </button>
            </div>

            {showNew && (
                <form onSubmit={createNew}>
                    <label>
                        Nombre
                        <input value={name} onChange={e => setName(e.target.value)} required />
                    </label>
                    <label>
                        Descripción
                        <input value={description} onChange={e => setDescription(e.target.value)} />
                    </label>
                    <label>
                        Orden
                        <input type="number" value={sortOrder}
                            onChange={e => setSortOrder(e.target.value)} />
                    </label>
                    <button type="submit" disabled={busy}>Crear</button>
                </form>
            )}

            {error && <p>{error}</p>}

            <table>
                <thead>
                    <tr>
                        <th>Nombre</th>
                        <th>Descripción</th>
                        <th>Orden</th>
                        <th>Activo</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map(t => editingId === t.id ? (
                        <tr key={t.id}>
                            <td><input value={editName} onChange={e => setEditName(e.target.value)} /></td>
                            <td><input value={editDescription} onChange={e => setEditDescription(e.target.value)} /></td>
                            <td><input type="number" value={editSortOrder}
                                onChange={e => setEditSortOrder(e.target.value)} /></td>
                            <td>{t.active ? 'sí' : 'no'}</td>
                            <td>
                                <button onClick={() => saveEdit(t.id)} disabled={busy}>Guardar</button>{' '}
                                <button onClick={() => setEditingId(null)}>Cancelar</button>
                            </td>
                        </tr>
                    ) : (
                        <tr key={t.id}>
                            <td>{t.name}</td>
                            <td>{t.description ?? '—'}</td>
                            <td>{t.sort_order}</td>
                            <td>{t.active ? 'sí' : 'no'}</td>
                            <td>
                                <button onClick={() => startEdit(t)}>Editar</button>{' '}
                                <button onClick={() => remove(t.id)}>Eliminar</button>
                            </td>
                        </tr>
                    ))}
                    {items.length === 0 && (
                        <tr><td colSpan={5}>Sin tipos de documento</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}