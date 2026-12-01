'use client'

import { createPortal } from 'react-dom'
import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  FileText,
  Printer,
  User,
  X,
} from 'lucide-react'

const INSTITUCION = {
  nombre: 'COLEGIO / INSTITUTO KORA',
  subtitulo: 'Estado de Cuenta y Solvencia Estudiantil',
  logoInstitucion: '/logo-institucion.png',
  logoMineduc: '/logo-mineduc.png',
}

const MESES_CICLO = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
] as const

export interface EstudianteCuenta {
  id: string
  codigo_personal?: string | null
  nombres: string
  apellidos: string
  grado: string
}

export interface PagoCuenta {
  id: string
  estudiante_id: string
  concepto: string
  mes_correspondiente: string | null
  monto: number
  metodo_pago?: string | null
  numero_recibo?: string | null
  fecha_pago: string
}

interface EstadoCuentaModalProps {
  estudiantes: EstudianteCuenta[]
  pagos: PagoCuenta[]
  anioActual: string
}

function formatoQuetzales(valor: number) {
  return new Intl.NumberFormat('es-GT', {
    style: 'currency',
    currency: 'GTQ',
  }).format(valor)
}

function normalizar(txt?: string | null) {
  return (txt ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function EstadoCuentaModal({
  estudiantes,
  pagos,
  anioActual,
}: EstadoCuentaModalProps) {
  const [abierto, setAbierto] = useState(false)
  const [estudianteId, setEstudianteId] = useState<string>(
    estudiantes[0]?.id ?? ''
  )

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAbierto(false)
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto])

  const estudiante = useMemo(
    () => estudiantes.find((e) => e.id === estudianteId) ?? null,
    [estudiantes, estudianteId]
  )

  const pagosAlumno = useMemo(() => {
    if (!estudianteId) return []
    return pagos
      .filter((p) => p.estudiante_id === estudianteId)
      .sort((a, b) => b.fecha_pago.localeCompare(a.fecha_pago))
  }, [pagos, estudianteId])

  const totalPagado = useMemo(
    () => pagosAlumno.reduce((acc, p) => acc + Number(p.monto || 0), 0),
    [pagosAlumno]
  )

  const inscripcionPagada = useMemo(() => {
    return pagosAlumno
      .filter((p) => normalizar(p.concepto) === 'inscripcion')
      .reduce((acc, p) => acc + Number(p.monto || 0), 0)
  }, [pagosAlumno])

  const estadoMeses = useMemo(() => {
    return MESES_CICLO.map((mes) => {
      const pagado = pagosAlumno
        .filter(
          (p) =>
            normalizar(p.concepto) === 'colegiatura' &&
            normalizar(p.mes_correspondiente) === normalizar(mes)
        )
        .reduce((acc, p) => acc + Number(p.monto || 0), 0)
      return { mes, pagado }
    })
  }, [pagosAlumno])

  const fechaImpresion = new Date().toLocaleDateString('es-GT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-700 shadow-xs transition hover:border-blue-300 hover:bg-blue-100 active:scale-[0.98] sm:w-auto"
      >
        <FileText className="h-4 w-4 text-blue-600"/>
        <span>Estado de cuenta</span>
      </button>

      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 sm:items-center sm:p-4 print:static print:block print:bg-white print:p-0"
            onClick={() => setAbierto(false)}
          >
            <div
              className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-none print:bg-white print:shadow-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera del modal (oculta al imprimir) */}
              <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6 print:hidden">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
                    <FileText className="h-5 w-5"/>
                  </div>
                  <div>
                    <h2 className="text-base font-bold sm:text-lg">
                      Estado de Cuenta por Alumno
                    </h2>
                    <p className="text-xs text-slate-400">
                      Solvencia anual ({anioActual}) e historial individual de
                      recibos
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    disabled={!estudiante}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4 text-blue-600"/>
                    <span>Imprimir</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    aria-label="Cerrar estado de cuenta"
                  >
                    <X className="h-5 w-5"/>
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6 print:overflow-visible print:p-0">
                {/* Selector de estudiante (oculto al imprimir) */}
                <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs print:hidden">
                  <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Seleccionar Estudiante
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"/>
                    <select
                      value={estudianteId}
                      onChange={(e) => setEstudianteId(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                    >
                      {estudiantes.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.apellidos}, {e.nombres} — {e.grado}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {estudiante && (
                  <>
                    {/* Encabezado oficial para impresión */}
                    <div className="hidden print:mb-4 print:block">
                      <div className="flex items-center justify-between gap-4 border-b-2 border-slate-800 pb-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={INSTITUCION.logoInstitucion}
                          alt="Logo institución"
                          className="h-14 w-14 object-contain"
                        />
                        <div className="flex-1 text-center">
                          <h1 className="text-base font-extrabold uppercase text-slate-900">
                            {INSTITUCION.nombre}
                          </h1>
                          <p className="text-xs font-semibold uppercase text-slate-700">
                            {INSTITUCION.subtitulo} · Ciclo {anioActual}
                          </p>
                          <p className="mt-1 text-[11px] text-slate-600">
                            Emisión: {fechaImpresion}
                          </p>
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={INSTITUCION.logoMineduc}
                          alt="Logo MINEDUC"
                          className="h-14 w-18 object-contain"
                        />
                      </div>
                    </div>

                    {/* Ficha del estudiante + Total */}
                    <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center print:rounded-none print:border-slate-300 print:p-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Estudiante
                        </p>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {estudiante.apellidos}, {estudiante.nombres}
                        </h3>
                        <p className="text-xs text-slate-600">
                          Grado: <strong>{estudiante.grado}</strong>
                          {estudiante.codigo_personal
                            ? ` · Código: ${estudiante.codigo_personal}`
                            : ''}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-right ring-1 ring-emerald-200/70 print:bg-white print:ring-slate-300">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 print:text-slate-600">
                          Total Pagado ({anioActual})
                        </p>
                        <p className="tabular-nums text-2xl font-black text-emerald-800 print:text-slate-900">
                          {formatoQuetzales(totalPagado)}
                        </p>
                      </div>
                    </div>

                    {/* Matriz de Solvencia (Inscripción + 10 meses) */}
                    <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs print:rounded-none print:border-slate-300 print:p-3">
                      <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-600">
                        Resumen de Solvencia ({anioActual})
                      </h4>

                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 print:grid-cols-4">
                        {/* Tarjeta Inscripción */}
                        <div
                          className={`rounded-xl border p-2.5 text-xs ${
                            inscripcionPagada > 0
                              ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                              : 'border-amber-200 bg-amber-50/70 text-amber-900'
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>Inscripción</span>
                            {inscripcionPagada > 0 ? (
                              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600"/>
                            ) : (
                              <Clock className="h-3.5 w-3.5 text-amber-600"/>
                            )}
                          </div>
                          <p className="tabular-nums mt-1 font-semibold">
                            {inscripcionPagada > 0
                              ? formatoQuetzales(inscripcionPagada)
                              : 'Pendiente'}
                          </p>
                        </div>

                        {/* Tarjetas Enero - Octubre */}
                        {estadoMeses.map(({ mes, pagado }) => (
                          <div
                            key={mes}
                            className={`rounded-xl border p-2.5 text-xs ${
                              pagado > 0
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span>{mes}</span>
                              {pagado > 0 ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600"/>
                              ) : (
                                <Clock className="h-3.5 w-3.5 text-slate-400"/>
                              )}
                            </div>
                            <p className="tabular-nums mt-1 font-semibold">
                              {pagado > 0
                                ? formatoQuetzales(pagado)
                                : 'Sin pago'}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Detalle de Recibos */}
                    <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs print:rounded-none print:border-slate-300">
                      <div className="border-b border-slate-100 bg-slate-50 px-5 py-3 print:bg-white print:px-3 print:py-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Historial de Recibos ({pagosAlumno.length})
                        </h4>
                      </div>

                      {pagosAlumno.length === 0 ? (
                        <p className="px-5 py-8 text-center text-xs text-slate-500">
                          No existen pagos registrados para este estudiante en{' '}
                          {anioActual}.
                        </p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-slate-200 bg-slate-50/50 font-bold uppercase text-slate-500 print:bg-white print:text-slate-800">
                              <tr>
                                <th className="px-4 py-2.5">Fecha</th>
                                <th className="px-4 py-2.5">Recibo</th>
                                <th className="px-4 py-2.5">Concepto</th>
                                <th className="px-4 py-2.5">Método</th>
                                <th className="px-4 py-2.5 text-right">
                                  Monto
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {pagosAlumno.map((p) => (
                                <tr key={p.id} className="print:break-inside-avoid">
                                  <td className="tabular-nums px-4 py-2.5 font-mono text-slate-600">
                                    {p.fecha_pago}
                                  </td>
                                  <td className="tabular-nums px-4 py-2.5 font-mono font-semibold text-slate-800">
                                    {p.numero_recibo ?? '—'}
                                  </td>
                                  <td className="px-4 py-2.5 font-medium capitalize text-slate-900">
                                    {p.concepto}
                                    {p.mes_correspondiente
                                      ? ` (${p.mes_correspondiente})`
                                      : ''}
                                  </td>
                                  <td className="px-4 py-2.5 capitalize text-slate-600">
                                    {p.metodo_pago ?? '—'}
                                  </td>
                                  <td className="tabular-nums px-4 py-2.5 text-right font-bold text-emerald-700 print:text-slate-900">
                                    {formatoQuetzales(Number(p.monto))}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* Pie de firmas (solo impresión) */}
                    <div className="hidden print:mt-12 print:grid print:break-inside-avoid print:grid-cols-2 print:gap-12 print:px-6">
                      <div className="text-center">
                        <div className="mx-auto w-56 border-t border-slate-800 pt-1.5">
                          <p className="text-xs font-bold text-slate-900">
                            Administración / Tesorería
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Firma y sello
                          </p>
                        </div>
                      </div>
                      <div className="text-center">
                        <div className="mx-auto w-56 border-t border-slate-800 pt-1.5">
                          <p className="text-xs font-bold text-slate-900">
                            Padre de Familia / Encargado
                          </p>
                          <p className="text-[10px] text-slate-500">
                            De enterado
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}