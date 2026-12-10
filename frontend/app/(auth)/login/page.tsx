'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiClientError } from '@/lib/api-client';

/*
 * NOTA: este componente usa clases Tailwind personalizadas
 * (dark-surface, dark-on-surface, gutter-md, headline-lg, etc.)
 * Copia el `theme.extend` del <script id="tailwind-config"> del HTML
 * original a tu tailwind.config.{js,ts} y activa el plugin `@tailwindcss/forms`
 * para que `focus:ring-*` y los estilos de inputs se rendericen.
 */

export default function LoginPage() {
    const router = useRouter();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const emailRef = useRef<HTMLInputElement | null>(null);
    const passwordRef = useRef<HTMLInputElement | null>(null);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        if (!email.trim() || !password.trim()) {
            setError('Completa tu email y contraseña.');
            return;
        }

        setLoading(true);
        try {
            await api.post('/api/v1/auth/login', { email, password });
            router.push('/dashboard');
            router.refresh();
        } catch (err) {
            if (err instanceof ApiClientError) setError(`${err.code}: ${err.message}`);
            else setError('Error de red');
        } finally {
            setLoading(false);
        }
    }

    // Cargar fuentes + Material Symbols una sola vez
    useEffect(() => {
        if (document.getElementById('auth-fonts')) return;
        const link = document.createElement('link');
        link.id = 'auth-fonts';
        link.rel = 'stylesheet';
        link.href =
            'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600&family=Red+Hat+Text:wght@500;600&family=Source+Code+Pro:wght@400&family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block';
        document.head.appendChild(link);
    }, []);

    // Fondo animado (blueprint grid + waves + nodos) — misma lógica del HTML
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const prefersReduced =
            window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

        let width = 0;
        let height = 0;
        let dpr = 1;
        let time = 0;
        let nodes: { x: number; y: number; vx: number; vy: number; r: number; bright: boolean }[] = [];

        let targetX = -9999;
        let targetY = -9999;
        let mouseX = -9999;
        let mouseY = -9999;
        let mouseActive = 0;
        let targetActive = 0;
        let focusDamp = 1;
        let targetFocusDamp = 1;

        let rafId = 0;

        function updateFocusState() {
            const active = document.activeElement;
            targetFocusDamp =
                active === emailRef.current || active === passwordRef.current ? 0.2 : 1;
        }

        function onMouseMove(e: MouseEvent) {
            targetX = e.clientX;
            targetY = e.clientY;
            if (mouseX < -1000) {
                mouseX = targetX;
                mouseY = targetY;
            }
            targetActive = 1;
        }

        function onMouseLeave() {
            targetActive = 0;
        }

        function initNodes() {
            nodes = [];
            const count = Math.max(20, Math.min(44, Math.floor((width * height) / 32000)));
            for (let i = 0; i < count; i++) {
                nodes.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    vx: (Math.random() - 0.5) * 0.22,
                    vy: (Math.random() - 0.5) * 0.22,
                    r: Math.random() * 1.2 + 0.6,
                    bright: Math.random() > 0.85,
                });
            }
        }

        // Arrow (no `function`): conserva el estrechamiento de canvas/ctx tras el guard inicial.
        const resize = () => {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            initNodes();
        }

        const drawFrame = () => {
            ctx.clearRect(0, 0, width, height);

            mouseX += (targetX - mouseX) * 0.12;
            mouseY += (targetY - mouseY) * 0.12;
            mouseActive += (targetActive - mouseActive) * 0.08;
            focusDamp += (targetFocusDamp - focusDamp) * 0.08;

            const gridStep = 64;
            const haloRadius = 240;
            const effectiveHalo = mouseActive * focusDamp;

            // 1. Grid base
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            for (let gx = 0; gx <= width; gx += gridStep) {
                ctx.moveTo(gx, 0);
                ctx.lineTo(gx, height);
            }
            for (let gy = 0; gy <= height; gy += gridStep) {
                ctx.moveTo(0, gy);
                ctx.lineTo(width, gy);
            }
            ctx.stroke();

            // 2. Halo blueprint + crosshairs + coordenadas
            if (effectiveHalo > 0.01 && mouseX > -500) {
                const grad = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, haloRadius);
                grad.addColorStop(0, `rgba(255, 255, 255, ${(0.045 * effectiveHalo).toFixed(4)})`);
                grad.addColorStop(0.55, `rgba(198, 198, 198, ${(0.018 * effectiveHalo).toFixed(4)})`);
                grad.addColorStop(1, 'rgba(19, 19, 19, 0)');
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(mouseX, mouseY, haloRadius, 0, Math.PI * 2);
                ctx.fill();

                ctx.save();
                ctx.beginPath();
                ctx.arc(mouseX, mouseY, haloRadius, 0, Math.PI * 2);
                ctx.clip();
                ctx.strokeStyle = `rgba(255, 255, 255, ${(0.08 * effectiveHalo).toFixed(4)})`;
                ctx.lineWidth = 1;
                ctx.beginPath();
                const startCol = Math.max(0, Math.floor((mouseX - haloRadius) / gridStep));
                const endCol = Math.ceil((mouseX + haloRadius) / gridStep);
                const startRow = Math.max(0, Math.floor((mouseY - haloRadius) / gridStep));
                const endRow = Math.ceil((mouseY + haloRadius) / gridStep);

                for (let c = startCol; c <= endCol; c++) {
                    const lx = c * gridStep;
                    ctx.moveTo(lx, Math.max(0, mouseY - haloRadius));
                    ctx.lineTo(lx, Math.min(height, mouseY + haloRadius));
                }
                for (let r = startRow; r <= endRow; r++) {
                    const ly = r * gridStep;
                    ctx.moveTo(Math.max(0, mouseX - haloRadius), ly);
                    ctx.lineTo(Math.min(width, mouseX + haloRadius), ly);
                }
                ctx.stroke();
                ctx.restore();

                let nearestDist = Infinity;
                let nearestX = 0;
                let nearestY = 0;
                let nearestCol = 0;
                let nearestRow = 0;

                for (let col = startCol; col <= endCol; col++) {
                    for (let row = startRow; row <= endRow; row++) {
                        const ix = col * gridStep;
                        const iy = row * gridStep;
                        const dx = ix - mouseX;
                        const dy = iy - mouseY;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        if (dist < haloRadius) {
                            const falloff = Math.pow(1 - dist / haloRadius, 1.5) * effectiveHalo;
                            const crossSize = 4;
                            ctx.strokeStyle = `rgba(255, 255, 255, ${(0.38 * falloff).toFixed(3)})`;
                            ctx.lineWidth = 1;
                            ctx.beginPath();
                            ctx.moveTo(ix - crossSize, iy);
                            ctx.lineTo(ix + crossSize, iy);
                            ctx.moveTo(ix, iy - crossSize);
                            ctx.lineTo(ix, iy + crossSize);
                            ctx.stroke();

                            if (dist < nearestDist) {
                                nearestDist = dist;
                                nearestX = ix;
                                nearestY = iy;
                                nearestCol = col;
                                nearestRow = row;
                            }
                        }
                    }
                }

                if (nearestDist < gridStep) {
                    const coordAlpha = Math.pow(1 - nearestDist / gridStep, 1.2) * 0.45 * effectiveHalo;
                    ctx.font = '10px "Source Code Pro", monospace';
                    ctx.fillStyle = `rgba(226, 226, 226, ${coordAlpha.toFixed(3)})`;
                    const label =
                        (nearestCol < 10 ? '0' : '') + nearestCol + ',' +
                        (nearestRow < 10 ? '0' : '') + nearestRow;
                    ctx.fillText(label, nearestX + 7, nearestY - 6);
                }
            }

            // 3. Waves
            const waveCount = 5;
            for (let w = 0; w < waveCount; w++) {
                const ratio = w / (waveCount - 1);
                const baseY = height * (0.18 + ratio * 0.64);
                const amp = 24 + w * 6;
                const freq = 0.0022 + w * 0.00035;
                const phase = time * (0.3 + w * 0.05) + w * 1.1;

                ctx.beginPath();
                for (let x = 0; x <= width; x += 18) {
                    const y =
                        baseY +
                        Math.sin(x * freq + phase) * amp +
                        Math.cos(x * freq * 0.5 - phase * 0.7) * (amp * 0.4);
                    if (x === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                const waveAlpha = (w % 2 === 0 ? 0.08 : 0.05) * (0.45 + 0.55 * focusDamp);
                ctx.strokeStyle = `rgba(198, 198, 198, ${waveAlpha.toFixed(3)})`;
                ctx.lineWidth = 1;
                ctx.stroke();
            }

            // 4. Nodos
            const speedScale = prefersReduced ? 0 : 0.25 + 0.75 * focusDamp;
            for (let i = 0; i < nodes.length; i++) {
                const n = nodes[i];
                if (speedScale > 0) {
                    n.x += n.vx * speedScale;
                    n.y += n.vy * speedScale;
                    if (n.x < 0) n.x = width;
                    if (n.x > width) n.x = 0;
                    if (n.y < 0) n.y = height;
                    if (n.y > height) n.y = 0;
                }
                const nodeAlpha = (n.bright ? 0.34 : 0.2) * (0.5 + 0.5 * focusDamp);
                ctx.fillStyle = n.bright
                    ? `rgba(255, 255, 255, ${nodeAlpha.toFixed(3)})`
                    : `rgba(145, 145, 145, ${nodeAlpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
                ctx.fill();
            }
        }

        function loop() {
            time += 0.016 * (0.25 + 0.75 * focusDamp);
            drawFrame();
            if (!prefersReduced) {
                rafId = requestAnimationFrame(loop);
            }
        }

        resize();
        window.addEventListener('resize', resize);
        window.addEventListener('mousemove', onMouseMove, { passive: true });
        document.addEventListener('mouseleave', onMouseLeave);

        const eEl = emailRef.current;
        const pEl = passwordRef.current;
        eEl?.addEventListener('focus', updateFocusState);
        eEl?.addEventListener('blur', updateFocusState);
        pEl?.addEventListener('focus', updateFocusState);
        pEl?.addEventListener('blur', updateFocusState);

        if (prefersReduced) drawFrame();
        else rafId = requestAnimationFrame(loop);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener('resize', resize);
            window.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseleave', onMouseLeave);
            eEl?.removeEventListener('focus', updateFocusState);
            eEl?.removeEventListener('blur', updateFocusState);
            pEl?.removeEventListener('focus', updateFocusState);
            pEl?.removeEventListener('blur', updateFocusState);
        };
    }, []);

    return (
        <div className="relative min-h-screen w-full bg-dark-surface text-dark-on-surface font-body antialiased selection:bg-dark-primary selection:text-dark-on-primary">
            {/* Canvas detrás, fijo al viewport */}
            <canvas
                ref={canvasRef}
                aria-hidden="true"
                className="fixed inset-0 w-full h-full pointer-events-none z-0"
            />

            {/* main SIN fondo — así deja ver el canvas */}
            <main className="relative z-10 min-h-screen w-full flex flex-col items-center justify-center px-page-margin py-section">
                <div className="w-full max-w-[400px] flex flex-col gap-gutter-lg">

                    {/* Brand */}
                    <div className="flex items-center justify-between px-gutter-xs">
                        <div className="flex items-center gap-gutter-sm">
                            <span className="w-2.5 h-2.5 rounded-sm bg-dark-primary inline-block" aria-hidden="true" />
                            <span className="font-label text-label-md text-dark-on-surface-variant tracking-wider uppercase">
                                Documentos
                            </span>
                        </div>
                        <span className="font-mono text-mono-sm text-dark-outline">v1</span>
                    </div>

                    {/* Card */}
                    <article className="w-full rounded-md bg-dark-surface-container-low border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-lg">
                        <header className="flex flex-col gap-gutter-xs">
                            <h1 className="font-headline text-headline-lg text-dark-primary text-balance">
                                Iniciar sesión
                            </h1>
                            <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                                Ingresa tus credenciales para acceder a tu espacio de trabajo.
                            </p>
                        </header>

                        <form onSubmit={submit} className="flex flex-col gap-gutter-md" noValidate>
                            {/* Email */}
                            <label className="flex flex-col gap-gutter-xs w-full">
                                <span className="font-label text-label-md text-dark-on-surface">Email</span>
                                <div className="relative flex items-center">
                                    <span
                                        className="material-symbols-outlined text-[18px] text-dark-outline absolute left-gutter-md pointer-events-none"
                                        aria-hidden="true"
                                    >
                                        mail
                                    </span>
                                    <input
                                        ref={emailRef}
                                        id="email"
                                        name="email"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Email"
                                        autoComplete="email"
                                        required
                                        className="w-full rounded bg-dark-surface-container-lowest border border-dark-outline-variant pl-10 pr-gutter-md py-gutter-sm min-h-[44px] font-body text-body-md text-dark-on-surface placeholder:text-dark-outline transition-colors duration-state-change ease-state-change focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
                                    />
                                </div>
                            </label>

                            {/* Password */}
                            <label className="flex flex-col gap-gutter-xs w-full">
                                <span className="font-label text-label-md text-dark-on-surface">Contraseña</span>
                                <div className="relative flex items-center">
                                    <span
                                        className="material-symbols-outlined text-[18px] text-dark-outline absolute left-gutter-md pointer-events-none"
                                        aria-hidden="true"
                                    >
                                        lock
                                    </span>
                                    <input
                                        ref={passwordRef}
                                        id="password"
                                        name="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder="Contraseña"
                                        autoComplete="current-password"
                                        required
                                        className="w-full rounded bg-dark-surface-container-lowest border border-dark-outline-variant pl-10 pr-10 py-gutter-sm min-h-[44px] font-body text-body-md text-dark-on-surface placeholder:text-dark-outline transition-colors duration-state-change ease-state-change focus:border-dark-primary focus:ring-1 focus:ring-dark-primary focus:outline-none"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((v) => !v)}
                                        aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                                        className="absolute right-gutter-sm inline-flex items-center justify-center rounded-sm p-gutter-xs text-dark-on-surface-variant transition-colors duration-state-change ease-state-change hover:text-dark-primary hover:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-dark-primary"
                                    >
                                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                            {showPassword ? 'visibility_off' : 'visibility'}
                                        </span>
                                    </button>
                                </div>
                            </label>

                            {/* Error */}
                            {error && (
                                <div
                                    role="alert"
                                    className="w-full rounded bg-dark-error-container border border-dark-error px-gutter-md py-gutter-sm flex items-center gap-gutter-sm text-dark-on-error-container"
                                >
                                    <span
                                        className="material-symbols-outlined text-[18px] text-dark-error shrink-0"
                                        aria-hidden="true"
                                    >
                                        error
                                    </span>
                                    <span className="font-body text-body-sm text-dark-on-error-container">
                                        {error}
                                    </span>
                                </div>
                            )}

                            {/* Submit */}
                            <div className="pt-gutter-xs">
                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="w-full inline-flex items-center justify-center gap-gutter-sm rounded bg-dark-primary text-dark-on-primary px-gutter-lg py-gutter-sm min-h-[44px] font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-dark-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-dark-primary active:bg-dark-secondary disabled:bg-dark-surface-container-high disabled:text-dark-on-surface-variant disabled:cursor-not-allowed"
                                >
                                    <span>{loading ? 'Entrando...' : 'Entrar'}</span>
                                </button>
                            </div>
                        </form>
                    </article>

                </div>
            </main>
        </div>
    );
}