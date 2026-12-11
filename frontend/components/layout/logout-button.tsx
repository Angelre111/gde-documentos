'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api-client';

export function LogoutButton() {
    const router = useRouter();
    const [busy, setBusy] = useState(false);

    async function logout() {
        if (busy) return;
        setBusy(true);
        try {
            await api.post('/api/v1/auth/logout');
        } finally {
            router.push('/login');
            router.refresh();
        }
    }

    return (
        <button
            type="button"
            onClick={logout}
            disabled={busy}
            className="btn-shimmer group w-full flex items-center justify-center gap-2 px-4 min-h-[40px] rounded-[8px] bg-[#FFFFFF] text-[#131313] text-[14px] font-semibold tracking-tight hover:bg-[#E2E2E2] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all duration-150"
        >
            <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
            >
                <path
                    d="M13 14l4-4-4-4M17 10H7M11 17H5a2 2 0 01-2-2V5a2 2 0 012-2h6"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
            <span>{busy ? 'Cerrando sesión…' : 'Cerrar sesión'}</span>
        </button>
    );
}