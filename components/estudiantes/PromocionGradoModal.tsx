'use client'

import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  Loader2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import { promoverEstudiantesMasivo } from '@/app/actions/estudiantes'

export interface EstudiantePromocion {
  id: string
  codigo_personal?: string | null
  nombres: string
  apellidos: string
  grado: string
  ciclo_escolar?: number | null
  activo: boolean
}

interface PromocionGradoModalProps {
  estudiantes: EstudiantePromocion[]
  anioActual: number
}

export function PromocionGradoModal({
  estudiantes,
  anioActual,
}: PromocionGradoModalProps) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)

  const activos = useMemo(
    () => estudiantes.filter((e) => e.activo),
    [estudiantes]
  )

  const gradosDisponibles = useMemo(() => {
    return Array.from(
      new Set(activos.map((e) => e.grado?.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
  }, [activos])

  const [gradoOrigen, setGradoOrigen] = useState<string>('')
  const [accion, setAccion] = useState<'promover' | 'graduar'>('promover')
  const [gradoDestino, setGradoDestino] = useState<string>('')
  const [cicloOrigen, setCicloOrigen] = useState<number>(anioActual)
  const [cicloDestino, setCicloDestino] = useState<number>(anioActual + 1)
  const [seleccionados, setSeleccionados] = useState<Set<string>>(new Set())

  const [procesando, setProcesando] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [exito, setExito] = useState<string | null>(null)

  const alumnosDelGrado = useMemo(() => {
    if (!gradoOrigen) return []
    return activos.filter((e) => e.grado?.trim() === gradoOrigen)
  }, [activos, gradoOrigen])

  useEffect(() => {
    if (abierto && !gradoOrigen && gradosDisponibles.length > 0) {
      setGradoOrigen(gradosDisponibles[0])
    }
  }, [abierto, gradoOrigen, gradosDisponibles])

  // Seleccionar todos los alumnos del grado por defecto al cambiar de grado
  useEffect(() => {
    setSeleccionados(new Set(alumnosDelGrado.map((a) => a.id)))
    setError(null)
    setExito(null)
  }, [alumnosDelGrado])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !procesando) setAbierto(false)
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto, procesando])

  function toggleAlumno(id: string) {
    setSeleccionados((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleTodos() {
    if (seleccionados.size === alumnosDelGrado.length) {
      setSeleccionados(new Set())
    } else {
      setSeleccionados(new Set(alumnosDelGrado.map((a) => a.id)))
    }
  }

  async function manejarPromocion(e: React.FormEvent) {
    e.preventDefault()
    if (procesando) return

    setError(null)
    setExito(null)

    if (seleccionados.size === 0) {
      setError('Selecciona al menos un estudiante.')
      return
    }

    setProcesando(true)
    const res = await promoverEstudiantesMasivo({
      estudiante_ids: Array.from(seleccionados),
      grado_origen: gradoOrigen,
      accion,
      grado_destino: accion === 'promover' ? gradoDestino : undefined,
      ciclo_origen: cicloOrigen,
      ciclo_destino: cicloDestino,
    })
    setProcesando(false)

    if (res.error) {
      setError(res.error)
      return
    }

    setExito(
      accion === 'promover'
        ? `Se promovieron ${res.total} estudiante(s) a ${gradoDestino} (Ciclo ${cicloDestino}).`
        : `Se marcaron ${res.total} estudiante(s) como graduados del ciclo ${cicloOrigen}.`
    )
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null)
          setExito(null)
          setAbierto(true)
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-semibold text-indigo-700 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-100 active:scale-[0.98] sm:w-auto"
      >
        <TrendingUp className="h-4 w-4 text-indigo-600" />
        <span>Promoción de grado</span>
      </button>

      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
            onClick={() => !procesando && setAbierto(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera */}
              <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold sm:text-lg">
                      Cierre de Ciclo y Promoción de Grado
                    </h2>
                    <p className="text-xs text-slate-400">
                      Promueve alumnos aprobados al siguiente grado conservando
                      su historial académico
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  disabled={procesando}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                  aria-label="Cerrar modal"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Formulario */}
              <form
                onSubmit={manejarPromocion}
                className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6"
              >
                {error && (
                  <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                  </div>
                )}

                {exito && (
                  <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{exito}</span>
                  </div>
                )}

                {/* Configuración de grados y ciclos */}
                <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Grado Actual (Origen)
                      </label>
                      <select
                        value={gradoOrigen}
                        onChange={(e) => setGradoOrigen(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
                      >
                        {gradosDisponibles.length === 0 ? (
                          <option value="">No hay grados activos</option>
                        ) : (
                          gradosDisponibles.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Acción de Fin de Ciclo
                      </label>
                      <select
                        value={accion}
                        onChange={(e) =>
                          setAccion(e.target.value as 'promover' | 'graduar')
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
                      >
                        <option value="promover">
                          Promover al siguiente grado
                        </option>
                        <option value="graduar">
                          Graduar / Egresar (Último año)
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Ciclo que finaliza
                      </label>
                      <input
                        type="number"
                        min={2020}
                        max={2100}
                        value={cicloOrigen}
                        onChange={(e) => setCicloOrigen(Number(e.target.value))}
                        className="tabular-nums w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
                      />
                    </div>

                    {accion === 'promover' && (
                      <>
                        <div>
                          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Nuevo Ciclo Escolar
                          </label>
                          <input
                            type="number"
                            min={2020}
                            max={2100}
                            value={cicloDestino}
                            onChange={(e) =>
                              setCicloDestino(Number(e.target.value))
                            }
                            className="tabular-nums w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
                          />
                        </div>

                        <div>
                          <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                            Grado Destino
                          </label>
                          <input
                            type="text"
                            required
                            value={gradoDestino}
                            onChange={(e) => setGradoDestino(e.target.value)}
                            placeholder="Ej. 6to administracion"
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-900 outline-none focus:border-indigo-600 focus:bg-white"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Lista de estudiantes del grado origen */}
                <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
                  <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-indigo-600" />
                      <span className="text-xs font-bold text-slate-800">
                        Estudiantes en {gradoOrigen || 'el grado'} (
                        {seleccionados.size} de {alumnosDelGrado.length}{' '}
                        seleccionados)
                      </span>
                    </div>

                    {alumnosDelGrado.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleTodos}
                        className="text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        {seleccionados.size === alumnosDelGrado.length
                          ? 'Desmarcar todos'
                          : 'Marcar todos'}
                      </button>
                    )}
                  </div>

                  {alumnosDelGrado.length === 0 ? (
                    <p className="px-5 py-8 text-center text-xs text-slate-500">
                      No hay estudiantes activos en este grado.
                    </p>
                  ) : (
                    <div className="max-h-60 divide-y divide-slate-100 overflow-y-auto">
                      {alumnosDelGrado.map((est) => {
                        const marcado = seleccionados.has(est.id)
                        return (
                          <label
                            key={est.id}
                            className="flex cursor-pointer items-center justify-between gap-3 px-5 py-2.5 transition hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-3">
                              <input
                                type="checkbox"
                                checked={marcado}
                                onChange={() => toggleAlumno(est.id)}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <div>
                                <p className="text-sm font-semibold text-slate-900">
                                  {est.apellidos}, {est.nombres}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  Código: {est.codigo_personal ?? 'N/A'} · Ciclo{' '}
                                  {est.ciclo_escolar ?? anioActual}
                                </p>
                              </div>
                            </div>

                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                marcado
                                  ? 'bg-indigo-50 text-indigo-700'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {marcado
                                ? accion === 'promover'
                                  ? 'Promover'
                                  : 'Graduar'
                                : 'Permanece / Repite'}
                            </span>
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>

                {/* Pie de acciones */}
                <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    disabled={procesando}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={procesando || seleccionados.size === 0}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition hover:from-indigo-700 hover:to-blue-800 disabled:opacity-60"
                  >
                    {procesando ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Procesando...</span>
                      </>
                    ) : (
                      <>
                        <span>
                          {accion === 'promover'
                            ? `Promover ${seleccionados.size} alumno(s)`
                            : `Graduar ${seleccionados.size} alumno(s)`}
                        </span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}