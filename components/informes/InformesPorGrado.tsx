'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  FileBarChart2,
  Layers,
  Printer,
  Search,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react'

export interface EstudianteInforme {
  id: string
  codigo_personal?: string | null
  nombres: string
  apellidos: string
  grado: string
}

export interface AsistenciaRegistro {
  estudiante_id: string
  estado: 'presente' | 'tarde' | 'ausente' | string
  fecha: string
}

export interface IncumplimientoRegistro {
  estudiante_id: string
  fecha: string
}

export interface RangosFechas {
  semanal: { inicio: string; fin: string }
  mensual: { inicio: string; fin: string }
  trimestral: { inicio: string; fin: string }
}

interface InformesPorGradoProps {
  estudiantes: EstudianteInforme[]
  asistencias: AsistenciaRegistro[]
  incumplimientos: IncumplimientoRegistro[]
  rangos: RangosFechas
  rol: 'director' | 'docente' | string
}

type PeriodoInforme = 'semanal' | 'mensual' | 'trimestral'

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function enRango(fecha: string, inicio: string, fin: string): boolean {
  const f = fecha.slice(0, 10)
  return f >= inicio && f <= fin
}

const GRADIENTES_GRADOS = [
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

function calcularResumenPeriodo(
  estudiantesLista: EstudianteInforme[],
  asistencias: AsistenciaRegistro[],
  incumplimientos: IncumplimientoRegistro[],
  inicio: string,
  fin: string
) {
  const ids = new Set(estudiantesLista.map((e) => e.id))
  let presentes = 0
  let tardes = 0
  let ausentes = 0
  let tareasInc = 0

  for (const a of asistencias) {
    if (!ids.has(a.estudiante_id) || !enRango(a.fecha, inicio, fin)) continue
    if (a.estado === 'presente') presentes += 1
    else if (a.estado === 'tarde') tardes += 1
    else if (a.estado === 'ausente') ausentes += 1
  }

  for (const t of incumplimientos) {
    if (!ids.has(t.estudiante_id) || !enRango(t.fecha, inicio, fin)) continue
    tareasInc += 1
  }

  const totalDias = presentes + tardes + ausentes
  const porcentaje =
    totalDias > 0 ? Math.round(((presentes + tardes) / totalDias) * 100) : 0

  return { presentes, tardes, ausentes, tareasInc, totalDias, porcentaje }
}

export function InformesPorGrado({
  estudiantes,
  asistencias,
  incumplimientos,
  rangos,
  rol,
}: InformesPorGradoProps) {
  const esDirector = rol === 'director'
  const [gradoActivo, setGradoActivo] = useState<string | null>(null)
  const [periodoActivo, setPeriodoActivo] = useState<PeriodoInforme>('semanal')
  const [busqueda, setBusqueda] = useState('')

  // KPIs globales (Vista 1)
  const globales = useMemo(
    () => ({
      semanal: calcularResumenPeriodo(
        estudiantes,
        asistencias,
        incumplimientos,
        rangos.semanal.inicio,
        rangos.semanal.fin
      ),
      mensual: calcularResumenPeriodo(
        estudiantes,
        asistencias,
        incumplimientos,
        rangos.mensual.inicio,
        rangos.mensual.fin
      ),
      trimestral: calcularResumenPeriodo(
        estudiantes,
        asistencias,
        incumplimientos,
        rangos.trimestral.inicio,
        rangos.trimestral.fin
      ),
    }),
    [estudiantes, asistencias, incumplimientos, rangos]
  )

  // Agrupación por grado
  const resumenGrados = useMemo(() => {
    const mapa = new Map<
      string,
      { nombre: string; estudiantes: EstudianteInforme[] }
    >()

    for (const est of estudiantes) {
      const limpio = est.grado?.trim() || 'Sin grado'
      const clave = claveGrado(limpio)
      if (!mapa.has(clave)) {
        mapa.set(clave, { nombre: limpio, estudiantes: [] })
      }
      mapa.get(clave)!.estudiantes.push(est)
    }

    return Array.from(mapa.values())
      .map((g) => ({
        ...g,
        semanal: calcularResumenPeriodo(
          g.estudiantes,
          asistencias,
          incumplimientos,
          rangos.semanal.inicio,
          rangos.semanal.fin
        ),
        mensual: calcularResumenPeriodo(
          g.estudiantes,
          asistencias,
          incumplimientos,
          rangos.mensual.inicio,
          rangos.mensual.fin
        ),
        trimestral: calcularResumenPeriodo(
          g.estudiantes,
          asistencias,
          incumplimientos,
          rangos.trimestral.inicio,
          rangos.trimestral.fin
        ),
      }))
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es', {
          numeric: true,
          sensitivity: 'base',
        })
      )
  }, [estudiantes, asistencias, incumplimientos, rangos])

  const grupoSeleccionado = useMemo(() => {
    if (!gradoActivo) return null
    const objetivo = claveGrado(gradoActivo)
    return resumenGrados.find((g) => claveGrado(g.nombre) === objetivo) ?? null
  }, [gradoActivo, resumenGrados])

  // Filas por estudiante del grado y período activo
  const filasEstudiantes = useMemo(() => {
    if (!grupoSeleccionado) return []
    const { inicio, fin } = rangos[periodoActivo]
    const q = busqueda.trim().toLowerCase()

    return grupoSeleccionado.estudiantes
      .filter((est) => {
        if (!q) return true
        const texto =
          `${est.apellidos} ${est.nombres} ${est.codigo_personal ?? ''}`.toLowerCase()
        return texto.includes(q)
      })
      .map((est) => {
        const asisEst = asistencias.filter(
          (a) => a.estudiante_id === est.id && enRango(a.fecha, inicio, fin)
        )
        const presentes = asisEst.filter((a) => a.estado === 'presente').length
        const tardes = asisEst.filter((a) => a.estado === 'tarde').length
        const ausentes = asisEst.filter((a) => a.estado === 'ausente').length
        const totalDias = presentes + tardes + ausentes
        const porcentaje =
          totalDias > 0
            ? Math.round(((presentes + tardes) / totalDias) * 100)
            : 0
        const tareasIncumplidas = incumplimientos.filter(
          (t) => t.estudiante_id === est.id && enRango(t.fecha, inicio, fin)
        ).length

        return {
          ...est,
          presentes,
          tardes,
          ausentes,
          totalDias,
          porcentaje,
          tareasIncumplidas,
        }
      })
  }, [
    grupoSeleccionado,
    periodoActivo,
    rangos,
    asistencias,
    incumplimientos,
    busqueda,
  ])

  // VISTA 2: Detalle del grado seleccionado
  if (grupoSeleccionado) {
    const metricasActivas = grupoSeleccionado[periodoActivo]
    const rangoActual = rangos[periodoActivo]

    const tarjetasPeriodo = [
      {
        id: 'semanal' as const,
        titulo: 'Informe Semanal',
        porcentaje: grupoSeleccionado.semanal.porcentaje,
        totalDias: grupoSeleccionado.semanal.totalDias,
        subtexto: `${rangos.semanal.inicio} al ${rangos.semanal.fin}`,
        icon: Clock,
        gradiente: 'from-blue-600 to-blue-700',
        sombra: 'shadow-blue-600/20',
      },
      {
        id: 'mensual' as const,
        titulo: 'Informe Mensual',
        porcentaje: grupoSeleccionado.mensual.porcentaje,
        totalDias: grupoSeleccionado.mensual.totalDias,
        subtexto: `${rangos.mensual.inicio} al ${rangos.mensual.fin}`,
        icon: CalendarDays,
        gradiente: 'from-violet-600 to-purple-700',
        sombra: 'shadow-violet-600/20',
      },
      {
        id: 'trimestral' as const,
        titulo: 'Informe Trimestral',
        porcentaje: grupoSeleccionado.trimestral.porcentaje,
        totalDias: grupoSeleccionado.trimestral.totalDias,
        subtexto: `${rangos.trimestral.inicio} al ${rangos.trimestral.fin}`,
        icon: CalendarRange,
        gradiente: 'from-emerald-500 to-teal-600',
        sombra: 'shadow-emerald-600/20',
      },
    ]

    return (
      <div className="space-y-6 print:space-y-0">
        {/* Barra superior de regreso */}
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                setGradoActivo(null)
                setBusqueda('')
                setPeriodoActivo('semanal')
              }}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
              aria-label="Volver a grados"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200/70">
                  Informe {periodoActivo}
                </span>
                <span className="tabular-nums text-xs font-medium text-slate-500">
                  Del {rangoActual.inicio} al {rangoActual.fin}
                </span>
              </div>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {grupoSeleccionado.nombre}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar estudiante..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10 sm:w-56"
              />
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir</span>
            </button>
          </div>
        </div>

        {/* 3 KPIs interactivos: Semanal, Mensual y Trimestral */}
        <div className="grid gap-5 sm:grid-cols-3 print:hidden">
          {tarjetasPeriodo.map((kpi) => {
            const Icon = kpi.icon
            const activo = periodoActivo === kpi.id
            return (
              <button
                key={kpi.id}
                type="button"
                onClick={() => setPeriodoActivo(kpi.id)}
                className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${kpi.gradiente} p-6 text-left text-white shadow-lg ${kpi.sombra} transition-all duration-200 hover:-translate-y-0.5 ${
                  activo
                    ? 'ring-4 ring-slate-900/25 ring-offset-2'
                    : 'opacity-85 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/85">
                      {kpi.titulo}
                    </p>
                    <p className="tabular-nums mt-2 text-3xl font-black tracking-tight sm:text-4xl">
                      {kpi.totalDias > 0 ? `${kpi.porcentaje}%` : '—'}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-white/80">
                      Asistencia del grado
                    </p>
                  </div>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/30">
                    <Icon className="h-5 w-5 text-white" />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3">
                  <span className="tabular-nums rounded-full bg-black/15 px-2.5 py-0.5 text-[11px] font-medium text-white/95">
                    {kpi.subtexto}
                  </span>
                  {activo && (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white">
                      Activo ●
                    </span>
                  )}
                </div>
              </button>
            )
          })}
        </div>

        {/* Resumen rápido del período activo */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Asistencia
              </p>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-emerald-600">
              {metricasActivas.totalDias > 0
                ? `${metricasActivas.porcentaje}%`
                : '—'}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Llegadas Tarde
              </p>
              <Clock className="h-4 w-4 text-amber-500" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-amber-600">
              {metricasActivas.tardes}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Inasistencias
              </p>
              <XCircle className="h-4 w-4 text-red-500" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-red-600">
              {metricasActivas.ausentes}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Tareas Incumplidas
              </p>
              <AlertTriangle className="h-4 w-4 text-slate-600" />
            </div>
            <p className="tabular-nums mt-2 text-2xl font-extrabold text-slate-900">
              {metricasActivas.tareasInc}
            </p>
          </div>
        </div>

        {/* Encabezado compacto solo para impresión */}
        <div className="hidden print:mb-2 print:flex print:items-baseline print:justify-between print:border-b print:border-slate-400 print:pb-1.5">
          <h2 className="text-sm font-bold text-slate-900">
            {grupoSeleccionado.nombre} — Informe {periodoActivo}
          </h2>
          <span className="tabular-nums text-[11px] text-slate-600">
            Del {rangoActual.inicio} al {rangoActual.fin} (
            {filasEstudiantes.length} alumnos)
          </span>
        </div>

        {/* Tabla detallada por estudiante */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs print:overflow-visible print:rounded-none print:border-none print:shadow-none">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4 print:hidden">
            <h3 className="text-sm font-bold text-slate-900">
              Detalle por Estudiante · {grupoSeleccionado.nombre}
            </h3>
            <span className="tabular-nums rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80">
              {filasEstudiantes.length}{' '}
              {filasEstudiantes.length === 1 ? 'estudiante' : 'estudiantes'}
            </span>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-sm print:text-[11px]">
              <thead className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500 print:table-header-group print:border-slate-400 print:bg-white print:text-[10px] print:text-slate-700">
                <tr>
                  <th className="px-6 py-3.5 print:px-2 print:py-1">
                    Estudiante
                  </th>
                  <th className="px-4 py-3.5 text-center print:px-2 print:py-1">
                    Presente
                  </th>
                  <th className="px-4 py-3.5 text-center print:px-2 print:py-1">
                    Tarde
                  </th>
                  <th className="px-4 py-3.5 text-center print:px-2 print:py-1">
                    Ausente
                  </th>
                  <th className="px-4 py-3.5 text-center print:px-2 print:py-1">
                    Tareas inc.
                  </th>
                  <th className="px-6 py-3.5 text-right print:px-2 print:py-1">
                    % Asistencia
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-slate-200">
                {filasEstudiantes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-10 text-center text-slate-500"
                    >
                      No hay estudiantes para mostrar con ese criterio.
                    </td>
                  </tr>
                ) : (
                  filasEstudiantes.map((f) => (
                    <tr
                      key={f.id}
                      className="transition hover:bg-slate-50/70 print:break-inside-avoid"
                    >
                      <td className="px-6 py-3.5 font-semibold text-slate-900 print:px-2 print:py-1 print:font-medium">
                        {f.apellidos}, {f.nombres}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-center font-semibold text-emerald-700 print:px-2 print:py-1 print:text-slate-900">
                        {f.presentes}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-center font-semibold text-amber-700 print:px-2 print:py-1 print:text-slate-900">
                        {f.tardes}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-center font-semibold text-red-700 print:px-2 print:py-1 print:text-slate-900">
                        {f.ausentes}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-center font-medium text-slate-700 print:px-2 print:py-1 print:text-slate-900">
                        {f.tareasIncumplidas}
                      </td>
                      <td className="tabular-nums px-6 py-3.5 text-right print:px-2 print:py-1">
                        {f.totalDias > 0 ? (
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold print:rounded-none print:bg-transparent print:p-0 print:text-[11px] print:text-slate-900 print:ring-0 ${
                              f.porcentaje >= 85
                                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70'
                                : f.porcentaje >= 70
                                  ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70'
                                  : 'bg-red-50 text-red-700 ring-1 ring-red-200/70'
                            }`}
                          >
                            {f.porcentaje}%
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    )
  }

  // VISTA 1: 3 KPIs Globales (Semanal / Mensual / Trimestral) + Tarjetas por Grado
  const kpisGlobales = [
    {
      titulo: 'Informe Semanal',
      valor:
        globales.semanal.totalDias > 0
          ? `${globales.semanal.porcentaje}%`
          : '—',
      subtexto: `${globales.semanal.ausentes} ausencias · ${globales.semanal.tareasInc} tareas inc.`,
      rango: `${rangos.semanal.inicio} al ${rangos.semanal.fin}`,
      icon: Clock,
      gradiente: 'from-blue-600 to-blue-700',
      sombra: 'shadow-blue-600/20',
      burbuja: 'bg-blue-400/35',
    },
    {
      titulo: 'Informe Mensual',
      valor:
        globales.mensual.totalDias > 0
          ? `${globales.mensual.porcentaje}%`
          : '—',
      subtexto: `${globales.mensual.ausentes} ausencias · ${globales.mensual.tareasInc} tareas inc.`,
      rango: `${rangos.mensual.inicio} al ${rangos.mensual.fin}`,
      icon: CalendarDays,
      gradiente: 'from-violet-600 to-purple-700',
      sombra: 'shadow-violet-600/20',
      burbuja: 'bg-violet-400/35',
    },
    {
      titulo: 'Informe Trimestral',
      valor:
        globales.trimestral.totalDias > 0
          ? `${globales.trimestral.porcentaje}%`
          : '—',
      subtexto: `${globales.trimestral.ausentes} ausencias · ${globales.trimestral.tareasInc} tareas inc.`,
      rango: `${rangos.trimestral.inicio} al ${rangos.trimestral.fin}`,
      icon: CalendarRange,
      gradiente: 'from-emerald-500 to-teal-600',
      sombra: 'shadow-emerald-600/20',
      burbuja: 'bg-emerald-300/35',
    },
  ]

  return (
    <div className="space-y-7">
      {/* 3 KPIs Globales */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {kpisGlobales.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.titulo}
              className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${kpi.gradiente} p-6 text-white shadow-lg ${kpi.sombra}`}
            >
              <div
                className={`pointer-events-none absolute -right-6 -bottom-6 h-24 w-24 rounded-full ${kpi.burbuja} blur-xl`}
              />
              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/85">
                    {kpi.titulo}
                  </p>
                  <p className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    {kpi.valor}
                  </p>
                  <p className="mt-1 text-xs font-medium text-white/85">
                    {kpi.subtexto}
                  </p>
                </div>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner ring-1 ring-white/30">
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </div>
              <div className="relative mt-4">
                <span className="tabular-nums inline-flex items-center rounded-full bg-black/15 px-2.5 py-1 text-[11px] font-medium text-white/95">
                  {kpi.rango}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Tarjetas por Grado */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Informes por Grado
            </h2>
            <p className="text-xs text-slate-500">
              {esDirector
                ? 'Selecciona un grado para abrir su informe semanal, mensual o trimestral'
                : 'Mostrando únicamente los grados asignados a tu perfil'}
            </p>
          </div>
          <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700 ring-1 ring-slate-200/80">
            <Layers className="h-3.5 w-3.5 text-blue-600" />
            {resumenGrados.length}{' '}
            {resumenGrados.length === 1 ? 'grado' : 'grados'}
          </span>
        </div>

        {resumenGrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200/80 bg-white px-6 py-14 text-center shadow-xs">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Sparkles className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">
              No hay grados disponibles todavía
            </p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resumenGrados.map((grupo, idx) => {
              const estilo = GRADIENTES_GRADOS[idx % GRADIENTES_GRADOS.length]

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
                      <FileBarChart2 className="h-5 w-5 text-white" />
                    </div>
                  </div>

                  <div className="relative mt-5 flex items-baseline gap-2">
                    <span className="tabular-nums text-4xl font-black tracking-tight">
                      {grupo.mensual.totalDias > 0
                        ? `${grupo.mensual.porcentaje}%`
                        : '—'}
                    </span>
                    <span className="text-xs font-semibold text-white/85">
                      asistencia del mes
                    </span>
                  </div>

                  <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-0.5 text-white/95">
                        <Users className="h-3 w-3" />
                        {grupo.estudiantes.length} alumnos
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-white">
                        {grupo.mensual.tareasInc} tareas inc.
                      </span>
                    </div>

                    <span className="text-xs font-bold text-white/90 transition-transform group-hover:translate-x-1">
                      Ver informes →
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}