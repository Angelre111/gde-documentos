'use client';

import { useEffect, useState } from 'react';
import { catalogsApi } from '@/services/catalogs';
import type { Location } from '@/services/catalogs';

export default function LocationsPage() {
    const [items, setItems] = useState<Location[]>([]);
    const [showInactive, setShowInactive] = useState(false);
    const [q, setQ] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const [showNew, setShowNew] = useState(false);
    const [name, setName] = useState('');
    const [code, setCode] = useState('');

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editName, setEditName] = useState('');
    const [editCode, setEditCode] = useState('');

    async function load() {
        setError(null);
        try {
            const r = await catalogsApi.locations({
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
            await catalogsApi.createLocation({
                name: name.trim(),
                code: code.trim() || null,
            });
            setName(''); setCode(''); setShowNew(false);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally { setBusy(false); }
    }

    function startEdit(l: Location) {
        setEditingId(l.id);
        setEditName(l.name);
        setEditCode(l.code ?? '');
    }

    async function saveEdit(id: string) {
        if (!editName.trim()) return;
        setBusy(true); setError(null);
        try {
            await catalogsApi.updateLocation(id, {
                name: editName.trim(),
                code: editCode.trim() || null,
            });
            setEditingId(null);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally { setBusy(false); }
    }

    async function remove(id: string) {
        if (!confirm('¿Eliminar esta ubicación?')) return;
        setError(null);
        try {
            await catalogsApi.removeLocation(id);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        }
    }

    return (
        <div>
            <h1>Ubicaciones</h1>

            <div>
                <input placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} />
                <label>
                    <input type="checkbox" checked={showInactive}
                        onChange={e => setShowInactive(e.target.checked)} />
                    Mostrar inactivas
                </label>
                <button onClick={() => setShowNew(v => !v)}>
                    {showNew ? 'Cancelar' : 'Nueva ubicación'}
                </button>
            </div>

            {showNew && (
                <form onSubmit={createNew}>
                    <label>Nombre
                        <input value={name} onChange={e => setName(e.target.value)} required />
                    </label>
                    <label>Código
                        <input value={code} onChange={e => setCode(e.target.value)} placeholder="Opcional" />
                    </label>
                    <button type="submit" disabled={busy}>Crear</button>
                </form>
            )}

            {error && <p>{error}</p>}

            <table>
                <thead>
                    <tr>
                        <th>Nombre</th>
                        <th>Código</th>
                        <th>Activa</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map(l => editingId === l.id ? (
                        <tr key={l.id}>
                            <td><input value={editName} onChange={e => setEditName(e.target.value)} /></td>
                            <td><input value={editCode} onChange={e => setEditCode(e.target.value)} /></td>
                            <td>{l.active ? 'sí' : 'no'}</td>
                            <td>
                                <button onClick={() => saveEdit(l.id)} disabled={busy}>Guardar</button>{' '}
                                <button onClick={() => setEditingId(null)}>Cancelar</button>
                            </td>
                        </tr>
                    ) : (
                        <tr key={l.id}>
                            <td>{l.name}</td>
                            <td>{l.code ?? '—'}</td>
                            <td>{l.active ? 'sí' : 'no'}</td>
                            <td>
                                <button onClick={() => startEdit(l)}>Editar</button>{' '}
                                <button onClick={() => remove(l.id)}>Eliminar</button>
                            </td>
                        </tr>
                    ))}
                    {items.length === 0 && (
                        <tr><td colSpan={4}>Sin ubicaciones</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}