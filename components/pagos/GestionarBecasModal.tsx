'use client'

import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  BadgePercent,
  CheckCircle2,
  Loader2,
  Save,
  Search,
  X,
} from 'lucide-react'
import { actualizarBecaEstudiante } from '@/app/actions/cuotas'

export interface EstudianteBeca {
  id: string
  nombres: string
  apellidos: string
  grado: string
  porcentaje_beca?: number | null
}

function normalizar(txt: string) {
  return txt
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function GestionarBecasModal({
  estudiantes,
}: {
  estudiantes: EstudianteBeca[]
}) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [becas, setBecas] = useState<Record<string, number>>({})
  const [guardandoId, setGuardandoId] = useState<string | null>(null)
  const [estado, setEstado] = useState<{
    tipo: 'ok' | 'error'
    texto: string
  } | null>(null)

  function abrirModal() {
    const mapa: Record<string, number> = {}
    for (const e of estudiantes) {
      mapa[e.id] = Number(e.porcentaje_beca ?? 0)
    }
    setBecas(mapa)
    setBusqueda('')
    setEstado(null)
    setAbierto(true)
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !guardandoId) setAbierto(false)
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto, guardandoId])

  const filtrados = useMemo(() => {
    const q = normalizar(busqueda)
    if (!q) return estudiantes
    return estudiantes.filter((e) =>
      normalizar(`${e.apellidos} ${e.nombres} ${e.grado}`).includes(q)
    )
  }, [estudiantes, busqueda])

  async function guardarBeca(est: EstudianteBeca) {
    const porcentaje = Math.min(100, Math.max(0, Math.round(becas[est.id] ?? 0)))
    setGuardandoId(est.id)
    setEstado(null)

    const res = await actualizarBecaEstudiante(est.id, porcentaje)
    setGuardandoId(null)

    if (res.error) {
      setEstado({ tipo: 'error', texto: res.error })
      return
    }

    setEstado({
      tipo: 'ok',
      texto: `Beca de ${est.apellidos}, ${est.nombres} actualizada a ${porcentaje}%.`,
    })
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={abrirModal}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-100 active:scale-[0.98] sm:w-auto"
      >
        <BadgePercent className="h-4 w-4 text-indigo-600" />
        <span>Becas</span>
      </button>

      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
            onClick={() => !guardandoId && setAbierto(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera */}
              <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
                    <BadgePercent className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold sm:text-lg">
                      Asignar Becas por Estudiante
                    </h2>
                    <p className="text-xs text-slate-400">
                      Descuento automático en cobros y reporte de morosos (0% a
                      100%)
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  disabled={Boolean(guardandoId)}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                  aria-label="Cerrar gestión de becas"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                {estado && (
                  <div
                    className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
                      estado.tipo === 'ok'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {estado.tipo === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <span>{estado.texto}</span>
                  </div>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={busqueda}
                    onChange={(e) => setBusqueda(e.target.value)}
                    placeholder="Buscar estudiante por nombre, apellido o grado..."
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
                  {filtrados.length === 0 ? (
                    <p className="px-5 py-10 text-center text-xs text-slate-500">
                      No se encontraron estudiantes con ese criterio.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {filtrados.map((est) => {
                        const valorActual = becas[est.id] ?? 0
                        const guardandoEste = guardandoId === est.id
                        return (
                          <div
                            key={est.id}
                            className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {est.apellidos}, {est.nombres}
                              </p>
                              <p className="text-xs text-slate-500">
                                {est.grado}
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <div className="relative">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  step={1}
                                  value={valorActual}
                                  onChange={(e) =>
                                    setBecas((prev) => ({
                                      ...prev,
                                      [est.id]: Math.min(
                                        100,
                                        Math.max(0, Number(e.target.value) || 0)
                                      ),
                                    }))
                                  }
                                  className="tabular-nums w-24 rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-3 pr-7 text-sm font-bold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
                                />
                                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                                  %
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => guardarBeca(est)}
                                disabled={Boolean(guardandoId)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {guardandoEste ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Save className="h-3.5 w-3.5" />
                                )}
                                <span>Guardar</span>
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}