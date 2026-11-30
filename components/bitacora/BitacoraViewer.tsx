'use client'

import { createPortal } from 'react-dom'
import { useEffect, useMemo, useState } from 'react'
import {
  Clock,
  Eye,
  Filter,
  History,
  Pencil,
  PlusCircle,
  Search,
  ShieldCheck,
  Trash2,
  User,
  X,
} from 'lucide-react'

export interface RegistroBitacora {
  id: string
  usuario_id: string
  usuario_nombre: string
  usuario_rol: string
  modulo: string
  accion: 'CREAR' | 'EDITAR' | 'ELIMINAR' | string
  registro_id?: string | null
  resumen: string
  datos_anteriores?: Record<string, unknown> | null
  datos_nuevos?: Record<string, unknown> | null
  created_at: string
}

interface BitacoraViewerProps {
  registros: RegistroBitacora[]
}

const MODULOS = [
  { id: 'todos', label: 'Todos los módulos' },
  { id: 'tareas', label: 'Tareas' },
  { id: 'notas', label: 'Notas' },
  { id: 'asistencia', label: 'Asistencia' },
  { id: 'estudiantes', label: 'Estudiantes' },
  { id: 'pagos', label: 'Pagos' },
  { id: 'usuarios', label: 'Usuarios' },
]

function formatearFechaHora(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('es-GT', {
    timeZone: 'America/Guatemala',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatearValor(valor: unknown): string {
  if (valor === null || valor === undefined || valor === '') return '—'
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
  if (Array.isArray(valor)) return valor.length > 0 ? valor.join(', ') : '—'
  if (typeof valor === 'object') return JSON.stringify(valor)
  return String(valor)
}

function badgeAccion(accion: string) {
  switch (accion) {
    case 'CREAR':
      return {
        clase:
          'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80',
        Icon: PlusCircle,
        texto: 'Creación',
      }
    case 'ELIMINAR':
      return {
        clase: 'bg-red-50 text-red-700 ring-1 ring-red-200/80',
        Icon: Trash2,
        texto: 'Eliminación',
      }
    default:
      return {
        clase: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80',
        Icon: Pencil,
        texto: 'Edición',
      }
  }
}

export function BitacoraViewer({ registros }: BitacoraViewerProps) {
  const [busqueda, setBusqueda] = useState('')
  const [filtroModulo, setFiltroModulo] = useState('todos')
  const [filtroAccion, setFiltroAccion] = useState('todas')
  const [seleccionado, setSeleccionado] = useState<RegistroBitacora | null>(
    null
  )

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setSeleccionado(null)
    }
    if (seleccionado) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [seleccionado])

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return registros.filter((r) => {
      const okModulo =
        filtroModulo === 'todos' || r.modulo.toLowerCase() === filtroModulo
      const okAccion = filtroAccion === 'todas' || r.accion === filtroAccion
      const okTexto =
        !q ||
        r.usuario_nombre.toLowerCase().includes(q) ||
        r.resumen.toLowerCase().includes(q) ||
        r.modulo.toLowerCase().includes(q)
      return okModulo && okAccion && okTexto
    })
  }, [registros, busqueda, filtroModulo, filtroAccion])

  // Claves unificadas para comparar Antes vs Después en el modal
  const camposComparados = useMemo(() => {
    if (!seleccionado) return []
    const ant = seleccionado.datos_anteriores ?? {}
    const nue = seleccionado.datos_nuevos ?? {}
    const claves = Array.from(new Set([...Object.keys(ant), ...Object.keys(nue)]))
      .filter((k) => !['id', 'usuario_id', 'creado_por'].includes(k))

    return claves.map((clave) => {
      const vAnt = formatearValor(ant[clave])
      const vNue = formatearValor(nue[clave])
      return {
        clave,
        anterior: vAnt,
        nuevo: vNue,
        cambio: seleccionado.accion === 'EDITAR' && vAnt !== vNue,
      }
    })
  }, [seleccionado])

  return (
    <>
      <section className="space-y-4">
        {/* Barra de filtros */}
        <div className="flex flex-col gap-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por docente, descripción o módulo..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={filtroModulo}
                onChange={(e) => setFiltroModulo(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-600 focus:bg-white"
              >
                {MODULOS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(['todas', 'CREAR', 'EDITAR', 'ELIMINAR'] as const).map(
                (acc) => (
                  <button
                    key={acc}
                    type="button"
                    onClick={() => setFiltroAccion(acc)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                      filtroAccion === acc
                        ? 'bg-[#0f172a] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {acc === 'todas'
                      ? 'Todas'
                      : acc === 'CREAR'
                        ? 'Crear'
                        : acc === 'EDITAR'
                          ? 'Editar'
                          : 'Eliminar'}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* Lista de eventos */}
        {filtrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-xs">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <History className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              No se encontraron eventos en la bitácora
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Ajusta los filtros o espera a que se registren movimientos en el
              sistema.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
            <div className="divide-y divide-slate-100">
              {filtrados.map((reg) => {
                const { clase, Icon, texto } = badgeAccion(reg.accion)
                const tieneDetalle = Boolean(
                  reg.datos_anteriores || reg.datos_nuevos
                )

                return (
                  <div
                    key={reg.id}
                    className="flex flex-col gap-3 px-5 py-4 transition hover:bg-slate-50/70 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${clase}`}
                        >
                          <Icon className="h-3 w-3" />
                          {texto}
                        </span>

                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                          {reg.modulo}
                        </span>

                        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                          <Clock className="h-3 w-3" />
                          {formatearFechaHora(reg.created_at)}
                        </span>
                      </div>

                      <p className="text-sm font-semibold text-slate-900">
                        {reg.resumen}
                      </p>

                      <p className="flex items-center gap-1.5 text-xs text-slate-500">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-medium text-slate-700">
                          {reg.usuario_nombre}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                          {reg.usuario_rol}
                        </span>
                      </p>
                    </div>

                    {tieneDetalle && (
                      <button
                        type="button"
                        onClick={() => setSeleccionado(reg)}
                        className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:border-blue-600 hover:bg-blue-50/50 hover:text-blue-700"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Ver cambios</span>
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </section>

      {/* Modal Comparativo Antes vs Después */}
      {seleccionado &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
            onClick={() => setSeleccionado(null)}
          >
            <div
              className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold">
                      Detalle de Auditoría
                    </h2>
                    <p className="text-xs text-slate-400">
                      {seleccionado.usuario_nombre} ·{' '}
                      {formatearFechaHora(seleccionado.created_at)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSeleccionado(null)}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                  aria-label="Cerrar detalle"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Resumen del movimiento
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {seleccionado.resumen}
                  </p>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Campo</th>
                        <th className="px-4 py-3">Antes</th>
                        <th className="px-4 py-3">Después</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {camposComparados.map((item) => (
                        <tr
                          key={item.clave}
                          className={item.cambio ? 'bg-amber-50/70' : ''}
                        >
                          <td className="px-4 py-2.5 font-semibold text-slate-700">
                            {item.clave}
                          </td>
                          <td className="px-4 py-2.5 text-slate-500">
                            {item.anterior}
                          </td>
                          <td
                            className={`px-4 py-2.5 font-medium ${
                              item.cambio ? 'text-amber-800' : 'text-slate-800'
                            }`}
                          >
                            {item.nuevo}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}