'use client';

import { useEffect, useState } from 'react';
import { catalogsApi } from '@/services/catalogs';
import type { Person } from '@/services/catalogs';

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

    useEffect(() => { load(); }, [q, showInactive]);

    async function createNew(e: React.FormEvent) {
        e.preventDefault();
        if (!fullName.trim()) return;
        setBusy(true); setError(null);
        try {
            await catalogsApi.createPerson({
                full_name: fullName.trim(),
                email: email.trim() || null,
                phone: phone.trim() || null,
                role: role.trim() || null,
            });
            setFullName(''); setEmail(''); setPhone(''); setRole('');
            setShowNew(false);
            await load();
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Error');
        } finally { setBusy(false); }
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
        setBusy(true); setError(null);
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
        } finally { setBusy(false); }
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

    return (
        <div>
            <h1>Personas</h1>

            <div>
                <input placeholder="Buscar…" value={q} onChange={e => setQ(e.target.value)} />
                <label>
                    <input type="checkbox" checked={showInactive}
                        onChange={e => setShowInactive(e.target.checked)} />
                    Mostrar inactivas
                </label>
                <button onClick={() => setShowNew(v => !v)}>
                    {showNew ? 'Cancelar' : 'Nueva persona'}
                </button>
            </div>

            {showNew && (
                <form onSubmit={createNew}>
                    <label>Nombre completo
                        <input value={fullName} onChange={e => setFullName(e.target.value)} required />
                    </label>
                    <label>Email
                        <input type="email" value={email} onChange={e => setEmail(e.target.value)} />
                    </label>
                    <label>Teléfono
                        <input value={phone} onChange={e => setPhone(e.target.value)} />
                    </label>
                    <label>Rol
                        <input value={role} onChange={e => setRole(e.target.value)} />
                    </label>
                    <button type="submit" disabled={busy}>Crear</button>
                </form>
            )}

            {error && <p>{error}</p>}

            <table>
                <thead>
                    <tr>
                        <th>Nombre</th>
                        <th>Email</th>
                        <th>Teléfono</th>
                        <th>Rol</th>
                        <th>Activa</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {items.map(p => editingId === p.id ? (
                        <tr key={p.id}>
                            <td><input value={editFullName} onChange={e => setEditFullName(e.target.value)} /></td>
                            <td><input value={editEmail} onChange={e => setEditEmail(e.target.value)} /></td>
                            <td><input value={editPhone} onChange={e => setEditPhone(e.target.value)} /></td>
                            <td><input value={editRole} onChange={e => setEditRole(e.target.value)} /></td>
                            <td>{p.active ? 'sí' : 'no'}</td>
                            <td>
                                <button onClick={() => saveEdit(p.id)} disabled={busy}>Guardar</button>{' '}
                                <button onClick={() => setEditingId(null)}>Cancelar</button>
                            </td>
                        </tr>
                    ) : (
                        <tr key={p.id}>
                            <td>{p.full_name}</td>
                            <td>{p.email ?? '—'}</td>
                            <td>{p.phone ?? '—'}</td>
                            <td>{p.role ?? '—'}</td>
                            <td>{p.active ? 'sí' : 'no'}</td>
                            <td>
                                <button onClick={() => startEdit(p)}>Editar</button>{' '}
                                <button onClick={() => remove(p.id)}>Eliminar</button>
                            </td>
                        </tr>
                    ))}
                    {items.length === 0 && (
                        <tr><td colSpan={6}>Sin personas</td></tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}