'use client';

import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';

export function LogoutButton() {
    const router = useRouter();

    async function logout() {
        try {
            await api.post('/api/v1/auth/logout');
        } finally {
            router.push('/login');
            router.refresh();
        }
    }

    return <button onClick={logout}>Cerrar sesión</button>;
}