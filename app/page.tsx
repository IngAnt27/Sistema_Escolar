'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { GraduationCap } from 'lucide-react'

export default function BienvenidaPage() {
  const router = useRouter()
  const [progreso, setProgreso] = useState(0)

  useEffect(() => {
    const prefiereMovimientoReducido =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefiereMovimientoReducido) {
      router.replace('/login')
      return
    }

    const duracionMs = 4000
    const inicioMs = Date.now()
    let redirigido = false

    const actualizarProgreso = () => {
      if (redirigido) return

      const transcurrido = Date.now() - inicioMs
      const porcentaje = Math.min(100, (transcurrido / duracionMs) * 100)
      setProgreso(porcentaje)

      if (porcentaje >= 100) {
        redirigido = true
        window.clearInterval(intervalId)
        window.setTimeout(() => {
          router.replace('/login')
        }, 150)
      }
    }

    actualizarProgreso()
    const intervalId = window.setInterval(actualizarProgreso, 40)

    return () => {
      window.clearInterval(intervalId)
    }
  }, [router])

  const mensajeEstado =
    progreso < 35
      ? 'Inicializando entorno escolar...'
      : progreso < 75
        ? 'Preparando módulos del sistema...'
        : 'Abriendo inicio de sesión...'

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F1F5F9] px-4 py-10 text-slate-900 sm:px-6">
      {/* Cuadrícula de fondo sutil */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.35) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Acentos suaves de luz */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-28 h-96 w-96 rounded-full bg-blue-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-28 -bottom-28 h-96 w-96 rounded-full bg-slate-900/5 blur-3xl"
      />

      {/* Tarjeta central grande y visible */}
      <section className="relative z-10 w-full max-w-xl rounded-3xl border border-slate-200/90 bg-white px-7 py-10 text-center shadow-2xl shadow-slate-900/10 sm:px-12 sm:py-12">
        {/* Logo de KORA con animación */}
        <div className="relative mx-auto mb-7 flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
          <span
            aria-hidden="true"
            className="absolute inset-1 animate-ping rounded-3xl bg-blue-500/15 [animation-duration:2.4s]"
          />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl bg-[#0f172a] text-white shadow-xl shadow-slate-900/20 ring-4 ring-blue-500/15 sm:h-28 sm:w-28">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2563EB] sm:h-16 sm:w-16">
              <GraduationCap className="h-8 w-8 text-white sm:h-9 sm:w-9" />
            </div>
          </div>
        </div>

        <p className="text-xs font-black uppercase tracking-[0.32em] text-[#2563EB] sm:text-sm">
          KORA
        </p>

        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Bienvenido a KORA
        </h1>

        <p className="mt-3 text-sm font-medium text-slate-500 sm:text-base">
          {mensajeEstado}
        </p>

        {/* Barra de carga de 4 segundos */}
        <div className="mt-9 space-y-2.5">
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progreso)}
            aria-label="Cargando acceso a KORA"
            className="h-3.5 w-full overflow-hidden rounded-full bg-slate-200/90"
          >
            <div
              className="h-full rounded-full bg-[#2563EB] transition-[width] duration-75 ease-linear"
              style={{ width: `${progreso}%` }}
            />
          </div>

          <div className="tabular-nums flex items-center justify-between text-xs font-semibold text-slate-500 sm:text-sm">
            <span>Redirigiendo a inicio de sesión</span>
            <span className="font-bold text-[#2563EB]">
              {Math.round(progreso)}%
            </span>
          </div>
        </div>
      </section>
    </main>
  )
}