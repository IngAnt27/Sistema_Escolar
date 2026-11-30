'use client'

import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Layers,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { crearTarea, editarTarea, eliminarTarea } from '@/app/actions/tareas'

export interface TareaItem {
  id: string
  titulo: string
  materia?: string | null
  grado: string
  descripcion?: string | null
  fecha_entrega?: string | null
  punteo?: number | null
  creado_por?: string | null
  create_at?: string | null
  bloque?: number | null
}

interface TareasPorGradoProps {
  tareas: TareaItem[]
  gradosDisponibles: string[]
  rol: 'director' | 'docente' | string
  usuarioId: string
  cursoDocente?: string
}

const BLOQUES_OPCIONES = [
  { valor: 1, corto: 'B1', label: 'Bloque I' },
  { valor: 2, corto: 'B2', label: 'Bloque II' },
  { valor: 3, corto: 'B3', label: 'Bloque III' },
  { valor: 4, corto: 'B4', label: 'Bloque IV' },
] as const

function etiquetaBloque(bloque?: number | null): string {
  const num = Number(bloque ?? 1)
  return BLOQUES_OPCIONES.find((b) => b.valor === num)?.label ?? 'Bloque I'
}

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function esVencida(fecha?: string | null): boolean {
  if (!fecha) return false
  const limite = new Date(fecha)
  if (Number.isNaN(limite.getTime())) return false
  const hoy = new Date()
  hoy.setHours(0, 0, 0, 0)
  return limite < hoy
}

function formatearFecha(fecha?: string | null): string {
  if (!fecha) return 'Sin fecha límite'
  const d = new Date(fecha)
  if (Number.isNaN(d.getTime())) return fecha
  return d.toLocaleDateString('es-GT', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function fechaParaInput(fecha?: string | null): string {
  if (!fecha) return ''
  return fecha.slice(0, 10)
}

const GRADIENTES_TARJETAS = [
  {
    gradiente: 'from-blue-600 to-blue-700',
    sombra: 'shadow-blue-600/20',
    burbuja: 'bg-blue-400/35',
  },
  {
    gradiente: 'from-slate-800 to-[#0f172a]',
    sombra: 'shadow-slate-900/20',
    burbuja: 'bg-blue-500/30',
  },
  {
    gradiente: 'from-emerald-500 to-teal-600',
    sombra: 'shadow-emerald-600/20',
    burbuja: 'bg-emerald-300/35',
  },
  {
    gradiente: 'from-violet-600 to-purple-700',
    sombra: 'shadow-violet-600/20',
    burbuja: 'bg-violet-400/35',
  },
  {
    gradiente: 'from-sky-500 to-indigo-600',
    sombra: 'shadow-sky-600/20',
    burbuja: 'bg-sky-300/35',
  },
]

export function TareasPorGrado({
  tareas,
  gradosDisponibles,
  rol,
  usuarioId,
  cursoDocente = '',
}: TareasPorGradoProps) {
  const router = useRouter()
  const esDirector = rol === 'director'

  const [gradoActivo, setGradoActivo] = useState<string | null>(null)
  const [busqueda, setBusqueda] = useState('')
  const [filtroTiempo, setFiltroTiempo] = useState<
    'todas' | 'activas' | 'vencidas'
  >('todas')
  const [filtroBloque, setFiltroBloque] = useState<number | 'todos'>('todos')

  // Estado del modal de Crear / Editar
  const [modalForm, setModalForm] = useState<{
    modo: 'crear' | 'editar'
    tarea?: TareaItem
  } | null>(null)
  const [titulo, setTitulo] = useState('')
  const [materia, setMateria] = useState('')
  const [gradoForm, setGradoForm] = useState('')
  const [bloqueForm, setBloqueForm] = useState<number>(1)
  const [descripcion, setDescripcion] = useState('')
  const [fechaEntrega, setFechaEntrega] = useState('')
  const [punteo, setPunteo] = useState('10')
  const [guardando, setGuardando] = useState(false)
  const [errorForm, setErrorForm] = useState<string | null>(null)

  // Estado del modal de Eliminar
  const [tareaAEliminar, setTareaAEliminar] = useState<TareaItem | null>(null)
  const [eliminando, setEliminando] = useState(false)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (modalForm && !guardando) setModalForm(null)
        if (tareaAEliminar && !eliminando) setTareaAEliminar(null)
      }
    }
    if (modalForm || tareaAEliminar) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [modalForm, guardando, tareaAEliminar, eliminando])

  function abrirCrear(gradoPreseleccionado?: string) {
    setTitulo('')
    setMateria(cursoDocente)
    setGradoForm(gradoPreseleccionado ?? gradosDisponibles[0] ?? '')
    setBloqueForm(filtroBloque === 'todos' ? 1 : filtroBloque)
    setDescripcion('')
    setFechaEntrega('')
    setPunteo('10')
    setErrorForm(null)
    setModalForm({ modo: 'crear' })
  }

  function abrirEditar(tarea: TareaItem) {
    setTitulo(tarea.titulo)
    setMateria(tarea.materia ?? '')
    setGradoForm(tarea.grado)
    setBloqueForm(Number(tarea.bloque ?? 1))
    setDescripcion(tarea.descripcion ?? '')
    setFechaEntrega(fechaParaInput(tarea.fecha_entrega))
    setPunteo(String(tarea.punteo ?? 10))
    setErrorForm(null)
    setModalForm({ modo: 'editar', tarea })
  }

  async function manejarGuardar(e: React.FormEvent) {
    e.preventDefault()
    if (!modalForm || guardando) return

    setGuardando(true)
    setErrorForm(null)

    const payload = {
      titulo,
      materia,
      grado: gradoForm,
      bloque: bloqueForm,
      descripcion,
      fecha_entrega: fechaEntrega,
      punteo: Number(punteo) || 10,
    }

    const res =
      modalForm.modo === 'crear'
        ? await crearTarea(payload)
        : await editarTarea(modalForm.tarea!.id, payload)

    setGuardando(false)

    if (res.error) {
      setErrorForm(res.error)
      return
    }

    setModalForm(null)
    router.refresh()
  }

  async function confirmarEliminar() {
    if (!tareaAEliminar || eliminando) return
    setEliminando(true)
    setErrorEliminar(null)

    const res = await eliminarTarea(tareaAEliminar.id)
    setEliminando(false)

    if (res.error) {
      setErrorEliminar(res.error)
      return
    }

    setTareaAEliminar(null)
    router.refresh()
  }

  const resumenGrados = useMemo(() => {
    const mapa = new Map<
      string,
      {
        nombre: string
        tareas: TareaItem[]
        activas: number
        vencidas: number
        puntosTotales: number
      }
    >()

    for (const g of gradosDisponibles) {
      const limpio = g.trim()
      if (!limpio) continue
      const clave = claveGrado(limpio)
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          nombre: limpio,
          tareas: [],
          activas: 0,
          vencidas: 0,
          puntosTotales: 0,
        })
      }
    }

    for (const t of tareas) {
      const limpio = t.grado?.trim() || 'Sin grado'
      const clave = claveGrado(limpio)
      if (!mapa.has(clave)) {
        mapa.set(clave, {
          nombre: limpio,
          tareas: [],
          activas: 0,
          vencidas: 0,
          puntosTotales: 0,
        })
      }
      const grupo = mapa.get(clave)!
      grupo.tareas.push(t)
      grupo.puntosTotales += Number(t.punteo ?? 0)
      if (esVencida(t.fecha_entrega)) {
        grupo.vencidas += 1
      } else {
        grupo.activas += 1
      }
    }

    return Array.from(mapa.values()).sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es', {
        numeric: true,
        sensitivity: 'base',
      })
    )
  }, [tareas, gradosDisponibles])

  const grupoSeleccionado = useMemo(() => {
    if (!gradoActivo) return null
    const objetivo = claveGrado(gradoActivo)
    return resumenGrados.find((g) => claveGrado(g.nombre) === objetivo) ?? null
  }, [gradoActivo, resumenGrados])

  const tareasFiltradas = useMemo(() => {
    if (!grupoSeleccionado) return []
    const q = busqueda.trim().toLowerCase()
    return grupoSeleccionado.tareas.filter((t) => {
      const vencida = esVencida(t.fecha_entrega)
      const coincideTiempo =
        filtroTiempo === 'todas'
          ? true
          : filtroTiempo === 'vencidas'
            ? vencida
            : !vencida

      const coincideBloque =
        filtroBloque === 'todos' || Number(t.bloque ?? 1) === filtroBloque

      const coincideTexto =
        !q ||
        t.titulo.toLowerCase().includes(q) ||
        (t.descripcion ?? '').toLowerCase().includes(q) ||
        (t.materia ?? '').toLowerCase().includes(q)

      return coincideTiempo && coincideBloque && coincideTexto
    })
  }, [grupoSeleccionado, busqueda, filtroTiempo, filtroBloque])

  const modales =
    typeof document !== 'undefined' ? (
      <>
        {/* Modal Crear / Editar Tarea */}
        {modalForm &&
          createPortal(
            <div
              className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
              onClick={() => !guardando && setModalForm(null)}
            >
              <div
                className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
                      {modalForm.modo === 'crear' ? (
                        <Plus className="h-5 w-5" />
                      ) : (
                        <Pencil className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <h2 className="text-base font-bold sm:text-lg">
                        {modalForm.modo === 'crear'
                          ? 'Nueva tarea'
                          : 'Editar tarea'}
                      </h2>
                      <p className="text-xs text-slate-400">
                        Los cambios quedan registrados en la bitácora de KORA
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalForm(null)}
                    disabled={guardando}
                    className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    aria-label="Cerrar modal"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form
                  onSubmit={manejarGuardar}
                  className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6"
                >
                  {errorForm && (
                    <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                      <span>{errorForm}</span>
                    </div>
                  )}

                  <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Título de la tarea
                      </label>
                      <input
                        required
                        value={titulo}
                        onChange={(e) => setTitulo(e.target.value)}
                        placeholder="Ej. Hoja de trabajo #2 - Fracciones"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Materia
                        </label>
                        <input
                          required
                          value={materia}
                          onChange={(e) => setMateria(e.target.value)}
                          placeholder="Ej. Matemáticas"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Grado
                        </label>
                        <select
                          required
                          value={gradoForm}
                          onChange={(e) => setGradoForm(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                        >
                          {gradosDisponibles.map((g) => (
                            <option key={claveGrado(g)} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Bloque / Unidad
                        </label>
                        <select
                          required
                          value={bloqueForm}
                          onChange={(e) => setBloqueForm(Number(e.target.value))}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                        >
                          {BLOQUES_OPCIONES.map((b) => (
                            <option key={b.valor} value={b.valor}>
                              {b.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Fecha de entrega
                        </label>
                        <input
                          type="date"
                          required
                          value={fechaEntrega}
                          onChange={(e) => setFechaEntrega(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>

                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Punteo (pts)
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          required
                          value={punteo}
                          onChange={(e) => setPunteo(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Descripción / Instrucciones
                      </label>
                      <textarea
                        rows={3}
                        value={descripcion}
                        onChange={(e) => setDescripcion(e.target.value)}
                        placeholder="Detalles opcionales para la entrega..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={() => setModalForm(null)}
                      disabled={guardando}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={guardando}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-blue-800 disabled:opacity-60"
                    >
                      {guardando ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Guardando...</span>
                        </>
                      ) : (
                        <span>
                          {modalForm.modo === 'crear'
                            ? 'Crear tarea'
                            : 'Guardar cambios'}
                        </span>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )}

        {/* Modal Confirmar Eliminación */}
        {tareaAEliminar &&
          createPortal(
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
              onClick={() => !eliminando && setTareaAEliminar(null)}
            >
              <div
                className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      ¿Eliminar esta tarea?
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      Se eliminará{' '}
                      <span className="font-semibold text-slate-900">
                        &ldquo;{tareaAEliminar.titulo}&rdquo;
                      </span>{' '}
                      de {tareaAEliminar.grado}. Esta acción quedará registrada
                      en la bitácora del sistema.
                    </p>
                  </div>
                </div>

                {errorEliminar && (
                  <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{errorEliminar}</span>
                  </div>
                )}

                <div className="mt-6 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setTareaAEliminar(null)}
                    disabled={eliminando}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={confirmarEliminar}
                    disabled={eliminando}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                  >
                    {eliminando ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Eliminando...</span>
                      </>
                    ) : (
                      <span>Sí, eliminar</span>
                    )}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
      </>
    ) : null

  // VISTA 2: Detalle de tareas del grado seleccionado
  if (grupoSeleccionado) {
    return (
      <>
        <div className="space-y-6">
          {/* Barra superior de regreso + Nueva tarea */}
          <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => {
                  setGradoActivo(null)
                  setBusqueda('')
                  setFiltroTiempo('todas')
                  setFiltroBloque('todos')
                }}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
                aria-label="Volver a grados"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200/70">
                    Grado seleccionado
                  </span>
                  <span className="tabular-nums text-xs font-semibold text-slate-500">
                    {grupoSeleccionado.tareas.length}{' '}
                    {grupoSeleccionado.tareas.length === 1 ? 'tarea' : 'tareas'}{' '}
                    · {grupoSeleccionado.puntosTotales} pts acumulados
                  </span>
                </div>
                <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                  {grupoSeleccionado.nombre}
                </h2>
              </div>
            </div>

            {/* Buscador + Filtros + Botón Nueva Tarea */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  placeholder="Buscar tarea o materia..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10 sm:w-48"
                />
              </div>

              {/* Filtro por Bloque */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => setFiltroBloque('todos')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    filtroBloque === 'todos'
                      ? 'bg-[#0f172a] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Todos
                </button>
                {BLOQUES_OPCIONES.map((b) => (
                  <button
                    key={b.valor}
                    type="button"
                    onClick={() => setFiltroBloque(b.valor)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      filtroBloque === b.valor
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {b.corto}
                  </button>
                ))}
              </div>

              {/* Filtro por Estado */}
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                {(['todas', 'activas', 'vencidas'] as const).map((est) => (
                  <button
                    key={est}
                    type="button"
                    onClick={() => setFiltroTiempo(est)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      filtroTiempo === est
                        ? 'bg-[#0f172a] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {est === 'todas'
                      ? 'Todas'
                      : est === 'activas'
                        ? 'Activas'
                        : 'Vencidas'}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => abrirCrear(grupoSeleccionado.nombre)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-blue-800"
              >
                <Plus className="h-4 w-4" />
                <span>Nueva tarea</span>
              </button>
            </div>
          </div>

          {/* Lista de tareas del grado */}
          {tareasFiltradas.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-xs">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <FileText className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                No hay tareas para mostrar en {grupoSeleccionado.nombre}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Prueba cambiando el filtro o crea una nueva tarea para este
                grado.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {tareasFiltradas.map((tarea) => {
                const vencida = esVencida(tarea.fecha_entrega)
                const puedeGestionar =
                  esDirector || tarea.creado_por === usuarioId

                return (
                  <article
                    key={tarea.id}
                    className="flex flex-col justify-between rounded-3xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                  >
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                            <BookOpen className="h-3 w-3 text-blue-600" />
                            {tarea.materia || 'General'}
                          </span>
                          <span className="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200/70">
                            {etiquetaBloque(tarea.bloque)}
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            vencida
                              ? 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
                              : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
                          }`}
                        >
                          {vencida ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <Clock className="h-3 w-3" />
                          )}
                          {vencida ? 'Vencida' : 'Activa'}
                        </span>
                      </div>

                      <div>
                        <h3 className="text-base font-bold text-slate-900">
                          {tarea.titulo}
                        </h3>
                        {tarea.descripcion && (
                          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                            {tarea.descripcion}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formatearFecha(tarea.fecha_entrega)}
                        </span>

                        <span className="tabular-nums inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700 ring-1 ring-blue-200/60">
                          <Award className="h-3 w-3" />
                          {tarea.punteo ?? 0} pts
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1">
                        <Link
                          href={`/dashboard/tareas/${tarea.id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          <span>Ver entregas</span>
                        </Link>

                        {puedeGestionar && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => abrirEditar(tarea)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
                              title="Editar tarea"
                              aria-label="Editar tarea"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setErrorEliminar(null)
                                setTareaAEliminar(tarea)
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-red-500 hover:bg-red-50 hover:text-red-600"
                              title="Eliminar tarea"
                              aria-label="Eliminar tarea"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
        {modales}
      </>
    )
  }

  // VISTA 1: Tarjetas KPI por Grado
  return (
    <>
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Tareas por Grado
            </h2>
            <p className="text-xs text-slate-500">
              {esDirector
                ? 'Selecciona un grado para ver todas sus tareas asignadas'
                : 'Mostrando únicamente los grados asignados a tu perfil'}
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80">
              <Layers className="h-3.5 w-3.5 text-blue-600" />
              {resumenGrados.length}{' '}
              {resumenGrados.length === 1 ? 'grado' : 'grados'}
            </span>

            {gradosDisponibles.length > 0 && (
              <button
                type="button"
                onClick={() => abrirCrear()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-blue-800"
              >
                <Plus className="h-4 w-4" />
                <span>Nueva tarea</span>
              </button>
            )}
          </div>
        </div>

        {resumenGrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-xs">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              No hay grados disponibles todavía
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {esDirector
                ? 'Registra estudiantes o crea una tarea para que aparezcan los grados.'
                : 'Solicita a Dirección que te asigne tus grados en Gestión de Usuarios.'}
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resumenGrados.map((grupo, idx) => {
              const estilo =
                GRADIENTES_TARJETAS[idx % GRADIENTES_TARJETAS.length]

              return (
                <button
                  key={claveGrado(grupo.nombre)}
                  type="button"
                  onClick={() => setGradoActivo(grupo.nombre)}
                  className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${estilo.gradiente} p-6 text-left text-white shadow-lg ${estilo.sombra} transition-all duration-200 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/30`}
                >
                  <div
                    className={`pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full ${estilo.burbuja} blur-xl transition-transform duration-300 group-hover:scale-125`}
                  />

                  <div className="relative flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                        Grado
                      </p>
                      <h3 className="mt-1 truncate text-xl font-extrabold tracking-tight">
                        {grupo.nombre}
                      </h3>
                    </div>

                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner ring-1 ring-white/30">
                      <Layers className="h-5 w-5 text-white" />
                    </div>
                  </div>

                  <div className="relative mt-5 flex items-baseline gap-2">
                    <span className="tabular-nums text-4xl font-black tracking-tight">
                      {grupo.tareas.length}
                    </span>
                    <span className="text-xs font-semibold text-white/85">
                      {grupo.tareas.length === 1
                        ? 'tarea asignada'
                        : 'tareas asignadas'}
                    </span>
                  </div>

                  <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-0.5 text-white/95">
                        <Clock className="h-3 w-3" />
                        {grupo.activas} activas
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-white">
                        <Award className="h-3 w-3" />
                        {grupo.puntosTotales} pts
                      </span>
                    </div>

                    <span className="text-xs font-bold text-white/90 transition-transform group-hover:translate-x-1">
                      Ver tareas →
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>
      {modales}
    </>
  )
}