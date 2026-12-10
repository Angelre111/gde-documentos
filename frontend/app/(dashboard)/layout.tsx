import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LogoutButton } from '@/components/layout/logout-button';
import { SidebarNav } from '@/components/layout/sidebar-nav';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:3000';

async function isAuthenticated(): Promise<boolean> {
    const cookieStore = cookies();
    const header = cookieStore
        .getAll()
        .map((c) => `${c.name}=${c.value}`)
        .join('; ');

    try {
        const res = await fetch(`${BACKEND_URL}/api/v1/auth/me`, {
            headers: { cookie: header },
            cache: 'no-store',
        });
        return res.ok;
    } catch {
        return false;
    }
}

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    if (!(await isAuthenticated())) {
        redirect('/login');
    }

    return (
        <div className="min-h-screen w-full flex bg-[#131313] text-[#E2E2E2] antialiased blueprint-bg selection:bg-[#FFFFFF] selection:text-[#1B1B1B]">
            {/* Barra lateral fija con Glassmorphism Acromático */}
            <aside className="w-64 shrink-0 min-h-screen sticky top-0 self-start border-r border-[#474747] bg-[#0E0E0E]/90 backdrop-blur-[12px] p-6 flex flex-col justify-between">
                <div className="flex flex-col gap-8">
                    {/* Encabezado de marca */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span
                                className="w-2.5 h-2.5 rounded-[4px] bg-[#FFFFFF] inline-block"
                                aria-hidden="true"
                            />
                            <h2 className="text-[15px] font-semibold tracking-tight text-[#FFFFFF]">
                                GDE Escolar
                            </h2>
                        </div>
                        <span className="font-mono text-[12px] text-[#919191]">v1</span>
                    </div>

                    {/* Navegación con cápsula deslizante */}
                    <SidebarNav />
                </div>

                {/* Cierre de sesión */}
                <div className="pt-6 border-t border-[#474747]">
                    <LogoutButton />
                </div>
            </aside>

            {/* Contenedor principal para children (/documents, /documents/new, etc.) */}
            <main className="flex-1 min-w-0 flex flex-col">
                {children}
            </main>
        </div>
    );
}

