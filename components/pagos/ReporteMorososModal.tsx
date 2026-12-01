'use client'

import { createPortal } from 'react-dom'
import { useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  Printer,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react'
import type { CuotaGrado } from '@/components/pagos/ConfigurarCuotasModal'

const INSTITUCION = {
  nombre: 'COLEGIO / INSTITUTO KORA',
  subtitulo: 'Reporte Oficial de Alumnos Morosos y Saldos Pendientes',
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

export interface EstudianteMorosidad {
  id: string
  codigo_personal?: string | null
  nombres: string
  apellidos: string
  grado: string
  telefono_encargado?: string | null
  porcentaje_beca?: number | null
}

export interface PagoMorosidad {
  id: string
  estudiante_id: string
  concepto: string
  mes_correspondiente: string | null
  monto: number
  fecha_pago: string
}

interface ReporteMorososModalProps {
  estudiantes: EstudianteMorosidad[]
  pagos: PagoMorosidad[]
  mesActualIndex: number // 0 = Enero ... 9 = Octubre
  cuotasPorGrado?: CuotaGrado[]
}

interface DetalleRubroAdeudado {
  rubro: string
  monto: number
}

interface AlumnoMoroso {
  estudiante: EstudianteMorosidad
  rubros: DetalleRubroAdeudado[]
  totalDeuda: number
}

function formatoQuetzales(valor: number) {
  return new Intl.NumberFormat('es-GT', {
    style: 'currency',
    currency: 'GTQ',
  }).format(valor)
}

function normalizarTexto(txt?: string | null) {
  return (txt ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function aplicarBeca(monto: number, porcentajeBeca?: number | null): number {
  const beca = Math.min(100, Math.max(0, Number(porcentajeBeca ?? 0)))
  const resultado = monto * (1 - beca / 100)
  return Math.round(resultado * 100) / 100
}

export function ReporteMorososModal({
  estudiantes,
  pagos,
  mesActualIndex,
  cuotasPorGrado = [],
}: ReporteMorososModalProps) {
  const [abierto, setAbierto] = useState(false)

  // Respaldo si algún grado no tiene tarifa configurada en configuracion_cuotas
  const tarifasIniciales = useMemo(() => {
    const col = pagos.find(
      (p) => normalizarTexto(p.concepto) === 'colegiatura' && Number(p.monto) > 0
    )
    const insc = pagos.find(
      (p) => normalizarTexto(p.concepto) === 'inscripcion' && Number(p.monto) > 0
    )
    return {
      colegiatura: col ? Number(col.monto) : 150,
      inscripcion: insc ? Number(insc.monto) : 150,
    }
  }, [pagos])

  const [cuotaMensual, setCuotaMensual] = useState<number>(
    tarifasIniciales.colegiatura
  )
  const [cuotaInscripcion, setCuotaInscripcion] = useState<number>(
    tarifasIniciales.inscripcion
  )
  const [cobrarInscripcion, setCobrarInscripcion] = useState<boolean>(true)
  const [hastaMesIdx, setHastaMesIdx] = useState<number>(
    Math.min(Math.max(mesActualIndex, 0), MESES_CICLO.length - 1)
  )
  const [gradoFiltro, setGradoFiltro] = useState<string>('todos')
  const [rubroFiltro, setRubroFiltro] = useState<
    'todos' | 'inscripcion' | 'colegiatura'
  >('todos')
  const [busqueda, setBusqueda] = useState<string>('')

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAbierto(false)
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto])

  const mapaCuotas = useMemo(() => {
    return new Map(cuotasPorGrado.map((c) => [normalizarTexto(c.grado), c]))
  }, [cuotasPorGrado])

  const gradosDisponibles = useMemo(() => {
    return Array.from(
      new Set(estudiantes.map((e) => e.grado?.trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }))
  }, [estudiantes])

  // Cálculo automático de alumnos morosos por grado, tarifa y beca
  const listaMorosos = useMemo<AlumnoMoroso[]>(() => {
    const mesesEvaluados = MESES_CICLO.slice(0, hastaMesIdx + 1)
    const q = normalizarTexto(busqueda)

    const resultado: AlumnoMoroso[] = []

    for (const est of estudiantes) {
      if (gradoFiltro !== 'todos' && est.grado !== gradoFiltro) continue

      if (q) {
        const textoEst = normalizarTexto(
          `${est.apellidos} ${est.nombres} ${est.grado} ${est.codigo_personal ?? ''}`
        )
        if (!textoEst.includes(q)) continue
      }

      // Si tiene 100% de beca, queda exento de morosidad
      const beca = Math.min(100, Math.max(0, Number(est.porcentaje_beca ?? 0)))
      if (beca >= 100) continue

      // Tarifa del grado (o respaldo manual si ese grado no tiene cuota configurada)
      const tarifaGrado = mapaCuotas.get(normalizarTexto(est.grado))
      const baseInscripcion =
        tarifaGrado && Number(tarifaGrado.cuota_inscripcion) > 0
          ? Number(tarifaGrado.cuota_inscripcion)
          : cuotaInscripcion
      const baseColegiatura =
        tarifaGrado && Number(tarifaGrado.cuota_colegiatura) > 0
          ? Number(tarifaGrado.cuota_colegiatura)
          : cuotaMensual

      const cuotaInscReal = aplicarBeca(baseInscripcion, beca)
      const cuotaColReal = aplicarBeca(baseColegiatura, beca)

      const pagosEst = pagos.filter((p) => p.estudiante_id === est.id)
      const rubrosAdeudados: DetalleRubroAdeudado[] = []

      // 1. Verificar Inscripción
      if (
        cobrarInscripcion &&
        cuotaInscReal > 0 &&
        (rubroFiltro === 'todos' || rubroFiltro === 'inscripcion')
      ) {
        const pagadoInscripcion = pagosEst
          .filter((p) => normalizarTexto(p.concepto) === 'inscripcion')
          .reduce((acc, p) => acc + Number(p.monto || 0), 0)

        const saldoInsc = Math.max(0, cuotaInscReal - pagadoInscripcion)
        if (saldoInsc > 0) {
          rubrosAdeudados.push({
            rubro:
              pagadoInscripcion > 0
                ? 'Inscripción (saldo parcial)'
                : 'Inscripción',
            monto: saldoInsc,
          })
        }
      }

      // 2. Verificar Colegiaturas desde Enero hasta el mes de corte
      if (
        cuotaColReal > 0 &&
        (rubroFiltro === 'todos' || rubroFiltro === 'colegiatura')
      ) {
        for (const mes of mesesEvaluados) {
          const pagadoMes = pagosEst
            .filter(
              (p) =>
                normalizarTexto(p.concepto) === 'colegiatura' &&
                normalizarTexto(p.mes_correspondiente) === normalizarTexto(mes)
            )
            .reduce((acc, p) => acc + Number(p.monto || 0), 0)

          const saldoMes = Math.max(0, cuotaColReal - pagadoMes)
          if (saldoMes > 0) {
            rubrosAdeudados.push({
              rubro:
                pagadoMes > 0
                  ? `Colegiatura ${mes} (saldo)`
                  : `Colegiatura ${mes}`,
              monto: saldoMes,
            })
          }
        }
      }

      if (rubrosAdeudados.length > 0) {
        const totalDeuda = rubrosAdeudados.reduce((acc, r) => acc + r.monto, 0)
        resultado.push({
          estudiante: est,
          rubros: rubrosAdeudados,
          totalDeuda,
        })
      }
    }

    return resultado
  }, [
    estudiantes,
    pagos,
    mapaCuotas,
    hastaMesIdx,
    cuotaMensual,
    cuotaInscripcion,
    cobrarInscripcion,
    gradoFiltro,
    rubroFiltro,
    busqueda,
  ])

  const deudaTotalAcumulada = useMemo(
    () => listaMorosos.reduce((acc, item) => acc + item.totalDeuda, 0),
    [listaMorosos]
  )

  const fechaImpresion = new Date().toLocaleDateString('es-GT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  const usaTarifasConfiguradas = cuotasPorGrado.length > 0

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 shadow-xs transition hover:border-rose-300 hover:bg-rose-100 active:scale-[0.98] sm:w-auto"
      >
        <AlertTriangle className="h-4 w-4 text-rose-600" />
        <span>Listado de morosos</span>
        {listaMorosos.length > 0 && (
          <span className="tabular-nums rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">
            {listaMorosos.length}
          </span>
        )}
      </button>

      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/65 p-0 sm:items-center sm:p-4 print:static print:block print:bg-white print:p-0"
            onClick={() => setAbierto(false)}
          >
            <div
              className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl print:max-h-none print:max-w-none print:overflow-visible print:rounded-none print:border-none print:bg-white print:shadow-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera del modal (oculta al imprimir) */}
              <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6 print:hidden">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-500 text-white shadow-md shadow-rose-500/30">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold sm:text-lg">
                      Listado de Alumnos Morosos
                    </h2>
                    <p className="text-xs text-slate-400">
                      {usaTarifasConfiguradas
                        ? `Calculado con tarifas configuradas por grado y becas hasta ${MESES_CICLO[hastaMesIdx]}`
                        : `Cálculo automático de saldos pendientes hasta ${MESES_CICLO[hastaMesIdx]}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    disabled={listaMorosos.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-slate-100 disabled:opacity-50"
                  >
                    <Printer className="h-4 w-4 text-rose-600" />
                    <span>Imprimir listado</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    aria-label="Cerrar reporte de morosos"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* Contenido */}
              <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6 print:overflow-visible print:p-0">
                {/* Panel de parámetros y filtros */}
                <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5 print:hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
                      <SlidersHorizontal className="h-3.5 w-3.5 text-blue-600" />
                      <span>Parámetros de Cálculo y Filtros</span>
                    </div>

                    <div className="flex items-center gap-3 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 font-bold text-rose-700 ring-1 ring-rose-200/70">
                        <Users className="h-3.5 w-3.5" />
                        {listaMorosos.length} morosos
                      </span>
                      <span className="tabular-nums rounded-full bg-slate-900 px-3 py-1 font-bold text-white">
                        Total por cobrar: {formatoQuetzales(deudaTotalAcumulada)}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Corte hasta mes
                      </label>
                      <select
                        value={hastaMesIdx}
                        onChange={(e) => setHastaMesIdx(Number(e.target.value))}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
                      >
                        {MESES_CICLO.map((m, idx) => (
                          <option key={m} value={idx}>
                            Enero – {m}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Colegiatura Base (Q)
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={cuotaMensual}
                        onChange={(e) =>
                          setCuotaMensual(Math.max(0, Number(e.target.value)))
                        }
                        title="Solo aplica a grados sin tarifa configurada en Cuotas"
                        className="tabular-nums w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Inscripción Base (Q)
                        </label>
                        <label className="inline-flex cursor-pointer items-center gap-1 text-[10px] font-semibold text-blue-600">
                          <input
                            type="checkbox"
                            checked={cobrarInscripcion}
                            onChange={(e) =>
                              setCobrarInscripcion(e.target.checked)
                            }
                            className="rounded border-slate-300"
                          />
                          Evaluar
                        </label>
                      </div>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        disabled={!cobrarInscripcion}
                        value={cuotaInscripcion}
                        onChange={(e) =>
                          setCuotaInscripcion(
                            Math.max(0, Number(e.target.value))
                          )
                        }
                        title="Solo aplica a grados sin tarifa configurada en Cuotas"
                        className="tabular-nums w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white disabled:opacity-50"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Filtrar Grado
                      </label>
                      <select
                        value={gradoFiltro}
                        onChange={(e) => setGradoFiltro(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
                      >
                        <option value="todos">Todos los grados</option>
                        {gradosDisponibles.map((g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Filtrar Rubro
                      </label>
                      <div className="relative">
                        <Filter className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                        <select
                          value={rubroFiltro}
                          onChange={(e) =>
                            setRubroFiltro(
                              e.target.value as
                                | 'todos'
                                | 'inscripcion'
                                | 'colegiatura'
                            )
                          }
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-semibold text-slate-800 outline-none focus:border-blue-600 focus:bg-white"
                        >
                          <option value="todos">Todos los rubros</option>
                          <option value="colegiatura">Solo Colegiaturas</option>
                          <option value="inscripcion">Solo Inscripción</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      placeholder="Buscar alumno por nombre, apellido o código..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Encabezado oficial para impresión */}
                <div className="hidden print:mb-4 print:block">
                  <div className="flex items-center justify-between gap-4 border-b-2 border-slate-800 pb-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={INSTITUCION.logoInstitucion}
                      alt="Logo institución"
                      className="h-16 w-16 object-contain"
                    />

                    <div className="flex-1 text-center">
                      <h1 className="text-base font-extrabold uppercase tracking-wide text-slate-900">
                        {INSTITUCION.nombre}
                      </h1>
                      <p className="text-xs font-semibold uppercase text-slate-700">
                        {INSTITUCION.subtitulo}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Grado:{' '}
                        <strong>
                          {gradoFiltro === 'todos'
                            ? 'Todos los grados'
                            : gradoFiltro}
                        </strong>{' '}
                        · Corte:{' '}
                        <strong>Enero a {MESES_CICLO[hastaMesIdx]}</strong> ·
                        Emisión: {fechaImpresion}
                      </p>
                    </div>

                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={INSTITUCION.logoMineduc}
                      alt="Logo MINEDUC"
                      className="h-16 w-20 object-contain"
                    />
                  </div>
                </div>

                {/* Tabla de Alumnos Morosos */}
                <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs print:overflow-visible print:rounded-none print:border-none print:shadow-none">
                  {listaMorosos.length === 0 ? (
                    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                        <CheckCircle2 className="h-6 w-6" />
                      </div>
                      <p className="text-sm font-bold text-slate-800">
                        ¡Sin alumnos morosos en este filtro!
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Todos los estudiantes seleccionados están solventes hasta{' '}
                        {MESES_CICLO[hastaMesIdx]}.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto print:overflow-visible">
                      <table className="w-full text-left text-sm print:text-[11px]">
                        <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 print:table-header-group print:border-slate-400 print:bg-white print:text-[10px] print:text-slate-800">
                          <tr>
                            <th className="px-4 py-3 print:px-2 print:py-1">
                              No.
                            </th>
                            <th className="px-4 py-3 print:px-2 print:py-1">
                              Estudiante
                            </th>
                            <th className="px-4 py-3 print:px-2 print:py-1">
                              Grado
                            </th>
                            <th className="px-4 py-3 print:px-2 print:py-1">
                              Rubros Adeudados (Detalle)
                            </th>
                            <th className="px-4 py-3 text-right print:px-2 print:py-1">
                              Total Adeudado
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 print:divide-slate-200">
                          {listaMorosos.map((item, idx) => {
                            const beca = Number(
                              item.estudiante.porcentaje_beca ?? 0
                            )
                            return (
                              <tr
                                key={item.estudiante.id}
                                className="align-top transition hover:bg-slate-50/70 print:break-inside-avoid"
                              >
                                <td className="tabular-nums px-4 py-3 text-xs font-semibold text-slate-500 print:px-2 print:py-1.5 print:text-slate-800">
                                  {idx + 1}
                                </td>
                                <td className="px-4 py-3 font-semibold text-slate-900 print:px-2 print:py-1.5 print:font-medium">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span>
                                      {item.estudiante.apellidos},{' '}
                                      {item.estudiante.nombres}
                                    </span>
                                    {beca > 0 && (
                                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-blue-200">
                                        Beca {beca}%
                                      </span>
                                    )}
                                  </div>
                                  {item.estudiante.telefono_encargado && (
                                    <span className="block text-[11px] font-normal text-slate-500 print:text-[10px]">
                                      Tel: {item.estudiante.telefono_encargado}
                                    </span>
                                  )}
                                </td>
                                <td className="whitespace-nowrap px-4 py-3 text-xs font-medium text-slate-700 print:px-2 print:py-1.5">
                                  {item.estudiante.grado}
                                </td>
                                <td className="px-4 py-3 print:px-2 print:py-1.5">
                                  <div className="flex flex-wrap gap-1.5 print:block print:space-y-0.5">
                                    {item.rubros.map((r, i) => (
                                      <span
                                        key={i}
                                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-800 ring-1 ring-rose-200/70 print:mr-2 print:inline print:rounded-none print:bg-transparent print:p-0 print:text-[10px] print:text-slate-800 print:ring-0"
                                      >
                                        <span>{r.rubro}:</span>
                                        <strong className="tabular-nums">
                                          {formatoQuetzales(r.monto)}
                                        </strong>
                                        {i < item.rubros.length - 1 && (
                                          <span className="hidden print:inline">
                                            {' '}
                                            ·
                                          </span>
                                        )}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-sm font-extrabold text-rose-700 print:px-2 print:py-1.5 print:text-[11px] print:text-slate-900">
                                  {formatoQuetzales(item.totalDeuda)}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                        <tfoot className="border-t-2 border-slate-300 bg-slate-50 font-bold text-slate-900 print:bg-white">
                          <tr>
                            <td
                              colSpan={4}
                              className="px-4 py-3 text-right text-xs uppercase tracking-wider print:px-2 print:py-1.5"
                            >
                              Total General Adeudado ({listaMorosos.length}{' '}
                              {listaMorosos.length === 1 ? 'alumno' : 'alumnos'}
                              ):
                            </td>
                            <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-base font-extrabold text-rose-700 print:px-2 print:py-1.5 print:text-xs print:text-slate-900">
                              {formatoQuetzales(deudaTotalAcumulada)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>

                {/* Pie de firmas solo para impresión */}
                {listaMorosos.length > 0 && (
                  <div className="hidden print:mt-14 print:grid print:break-inside-avoid print:grid-cols-2 print:gap-12 print:px-6">
                    <div className="text-center">
                      <div className="mx-auto w-56 border-t border-slate-800 pt-1.5">
                        <p className="text-xs font-bold text-slate-900">
                          Firma y Sello de Dirección
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {INSTITUCION.nombre}
                        </p>
                      </div>
                    </div>

                    <div className="text-center">
                      <div className="mx-auto w-56 border-t border-slate-800 pt-1.5">
                        <p className="text-xs font-bold text-slate-900">
                          Administración / Tesorería
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Control de Solvencia
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}