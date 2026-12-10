import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
    title: 'GDE Escolar',
    description: 'Gestor documental de dirección escolar',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="es">
            <body>{children}</body>
        </html>
    );
}