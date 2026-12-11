'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const NAV_ITEMS = [
    { href: '/dashboard', label: 'Panel', icon: 'dashboard' },
    { href: '/documents', label: 'Documentos', icon: 'folder_open' },
    { href: '/documents/new', label: 'Nuevo documento', icon: 'note_add' },
    { href: '/loans', label: 'Préstamos', icon: 'swap_horiz' },
    { href: '/intake', label: 'Bandeja', icon: 'inbox' },
    { href: '/committees', label: 'Comités', icon: 'groups' },
    { href: '/settings/document-types', label: 'Tipos de documento', icon: 'description' },
    { href: '/settings/locations', label: 'Ubicaciones', icon: 'place' },
    { href: '/settings/people', label: 'Personas', icon: 'person' },
] as const;

export function SidebarNav() {
    const pathname = usePathname();
    const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const [pillStyle, setPillStyle] = useState({ top: 0, height: 40 });

    const activeIndex = Math.max(
        0,
        NAV_ITEMS.findIndex((item) =>
            item.href === '/documents'
                ? pathname === '/documents'
                : pathname.startsWith(item.href)
        )
    );

    useEffect(() => {
        const activeEl = itemRefs.current[activeIndex];
        if (activeEl) {
            setPillStyle({
                top: activeEl.offsetTop,
                height: activeEl.offsetHeight,
            });
        }
    }, [activeIndex]);

    return (
        <nav aria-label="Navegación principal" className="relative flex flex-col gap-1">
            {/* Cápsula deslizante */}
            <div
                aria-hidden="true"
                className="absolute left-0 right-0 rounded-[8px] bg-[#2A2A2A] border border-[#474747] transition-all duration-200 ease-out pointer-events-none"
                style={{
                    height: `${pillStyle.height}px`,
                    transform: `translateY(${pillStyle.top}px)`,
                }}
            />

            {NAV_ITEMS.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        ref={(el) => {
                            itemRefs.current[idx] = el;
                        }}
                        className={`relative z-10 flex items-center gap-2 px-4 min-h-[40px] rounded-[8px] text-[14px] font-semibold transition-colors duration-150 ${isActive
                            ? 'text-[#FFFFFF]'
                            : 'text-[#C6C6C6] hover:text-[#FFFFFF]'
                            }`}
                    >
                        <span
                            className="material-symbols-outlined text-[18px]"
                            aria-hidden="true"
                        >
                            {item.icon}
                        </span>
                        <span>{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}