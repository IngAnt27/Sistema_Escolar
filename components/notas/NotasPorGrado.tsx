'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  GraduationCap,
  Layers,
  Printer,
  Search,
  Sparkles,
  Trophy,
  Users,
  XCircle,
} from 'lucide-react'
import { descargarCsv } from '@/lib/utils/exportarCsv'

// 👇 Edita aquí el nombre oficial y las rutas de tus logos en la carpeta /public
const INSTITUCION = {
  nombre: 'COLEGIO / INSTITUTO KORA',
  subtitulo: 'Cuadro Oficial de Calificaciones',
  logoInstitucion: '/logo-institucion.png',
  logoMineduc: '/logo-mineduc.png',
}

export interface EstudianteNota {
  id: string
  codigo_personal?: string | null
  nombres: string
  apellidos: string
  grado: string
}

export interface TareaNota {
  id: string
  titulo: string
  materia: string
  grado: string
  punteo: number
  bloque?: number | null
}

export interface EntregaNota {
  tarea_id: string
  estudiante_id: string
  entregada: boolean
  nota_obtenida: number | null
}

interface NotasPorGradoProps {
  estudiantes: EstudianteNota[]
  tareas: TareaNota[]
  entregas: EntregaNota[]
  rol: 'director' | 'docente' | string
}

type SeccionNotas = '1' | '2' | '3' | '4' | 'general'

const SECCIONES: {
  id: SeccionNotas
  titulo: string
  subtitulo: string
  etiqueta: string
  gradiente: string
  sombra: string
  burbuja: string
}[] = [
  {
    id: '1',
    titulo: 'Bloque I',
    subtitulo: 'Primer bimestre / unidad',
    etiqueta: 'Unidad 1',
    gradiente: 'from-blue-600 to-blue-700',
    sombra: 'shadow-blue-600/20',
    burbuja: 'bg-blue-400/35',
  },
  {
    id: '2',
    titulo: 'Bloque II',
    subtitulo: 'Segundo bimestre / unidad',
    etiqueta: 'Unidad 2',
    gradiente: 'from-sky-500 to-indigo-600',
    sombra: 'shadow-sky-600/20',
    burbuja: 'bg-sky-300/35',
  },
  {
    id: '3',
    titulo: 'Bloque III',
    subtitulo: 'Tercer bimestre / unidad',
    etiqueta: 'Unidad 3',
    gradiente: 'from-violet-600 to-purple-700',
    sombra: 'shadow-violet-600/20',
    burbuja: 'bg-violet-400/35',
  },
  {
    id: '4',
    titulo: 'Bloque IV',
    subtitulo: 'Cuarto bimestre / unidad',
    etiqueta: 'Unidad 4',
    gradiente: 'from-emerald-500 to-teal-600',
    sombra: 'shadow-emerald-600/20',
    burbuja: 'bg-emerald-300/35',
  },
  {
    id: 'general',
    titulo: 'Promedio General',
    subtitulo: 'Consolidado final de los 4 bloques',
    etiqueta: 'Anual',
    gradiente: 'from-slate-800 to-[#0f172a]',
    sombra: 'shadow-slate-900/25',
    burbuja: 'bg-amber-400/30',
  },
]

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export function NotasPorGrado({
  estudiantes,
  tareas,
  entregas,
  rol,
}: NotasPorGradoProps) {
  const esDirector = rol === 'director'
  const [seccionActiva, setSeccionActiva] = useState<SeccionNotas | null>(null)
  const [gradoActivo, setGradoActivo] = useState<string | null>(null)
  const [materiaActiva, setMateriaActiva] = useState<string>('todas')
  const [busqueda, setBusqueda] = useState('')

  // Mapa rápido de notas por estudiante_tarea
  const mapaNotasGlobal = useMemo(() => {
    const mapaTareas = new Map(tareas.map((t) => [t.id, t]))
    const mapa = new Map<string, number>()

    for (const ent of entregas) {
      const tarea = mapaTareas.get(ent.tarea_id)
      const notaFinal =
        Number(ent.nota_obtenida) > 0
          ? Number(ent.nota_obtenida)
          : ent.entregada && tarea
            ? Number(tarea.punteo)
            : 0
      mapa.set(`${ent.estudiante_id}_${ent.tarea_id}`, notaFinal)
    }
    return mapa
  }, [tareas, entregas])

  // Calcula nota acumulada de un estudiante en un bloque específico
  function calcularNotaBloque(
    estudianteId: string,
    tareasGrado: TareaNota[],
    bloqueNum: number
  ): number {
    const tareasBloque = tareasGrado.filter(
      (t) => Number(t.bloque ?? 1) === bloqueNum
    )
    const sumaBruta = tareasBloque.reduce(
      (acc, t) => acc + (mapaNotasGlobal.get(`${estudianteId}_${t.id}`) ?? 0),
      0
    )
    return Math.min(100, Number(sumaBruta.toFixed(2)))
  }

  // Resumen global de cada una de las 5 secciones (Vista 1)
  const resumenSecciones = useMemo(() => {
    const tareasPorGrado = new Map<string, TareaNota[]>()
    for (const t of tareas) {
      const c = claveGrado(t.grado ?? '')
      if (!tareasPorGrado.has(c)) tareasPorGrado.set(c, [])
      tareasPorGrado.get(c)!.push(t)
    }

    return SECCIONES.map((sec) => {
      let suma = 0
      let aprobados = 0
      const tareasSecCount =
        sec.id === 'general'
          ? tareas.length
          : tareas.filter((t) => Number(t.bloque ?? 1) === Number(sec.id))
              .length

      for (const est of estudiantes) {
        const tGrado = tareasPorGrado.get(claveGrado(est.grado ?? '')) ?? []
        let nota = 0
        if (sec.id === 'general') {
          const b1 = calcularNotaBloque(est.id, tGrado, 1)
          const b2 = calcularNotaBloque(est.id, tGrado, 2)
          const b3 = calcularNotaBloque(est.id, tGrado, 3)
          const b4 = calcularNotaBloque(est.id, tGrado, 4)
          nota = Number(((b1 + b2 + b3 + b4) / 4).toFixed(2))
        } else {
          nota = calcularNotaBloque(est.id, tGrado, Number(sec.id))
        }
        suma += nota
        if (nota >= 61) aprobados += 1
      }

      const promedio =
        estudiantes.length > 0 ? Math.round(suma / estudiantes.length) : 0

      return {
        ...sec,
        promedio,
        aprobados,
        tareasCount: tareasSecCount,
      }
    })
  }, [estudiantes, tareas, mapaNotasGlobal])

  // Resumen KPI por grado dentro de la sección seleccionada (Vista 2)
  const resumenGrados = useMemo(() => {
    if (!seccionActiva) return []
    const mapa = new Map<
      string,
      { nombre: string; estudiantes: EstudianteNota[]; tareas: TareaNota[] }
    >()

    for (const est of estudiantes) {
      const limpio = est.grado?.trim() || 'Sin grado'
      const clave = claveGrado(limpio)
      if (!mapa.has(clave)) {
        mapa.set(clave, { nombre: limpio, estudiantes: [], tareas: [] })
      }
      mapa.get(clave)!.estudiantes.push(est)
    }

    for (const t of tareas) {
      const limpio = t.grado?.trim() || 'Sin grado'
      const clave = claveGrado(limpio)
      if (mapa.has(clave)) {
        mapa.get(clave)!.tareas.push(t)
      }
    }

    return Array.from(mapa.values())
      .map((g) => {
        let sumaPromedios = 0
        let aprobados = 0

        for (const est of g.estudiantes) {
          let nota = 0
          if (seccionActiva === 'general') {
            const b1 = calcularNotaBloque(est.id, g.tareas, 1)
            const b2 = calcularNotaBloque(est.id, g.tareas, 2)
            const b3 = calcularNotaBloque(est.id, g.tareas, 3)
            const b4 = calcularNotaBloque(est.id, g.tareas, 4)
            nota = Number(((b1 + b2 + b3 + b4) / 4).toFixed(2))
          } else {
            nota = calcularNotaBloque(est.id, g.tareas, Number(seccionActiva))
          }
          sumaPromedios += nota
          if (nota >= 61) aprobados += 1
        }

        const totalEst = g.estudiantes.length
        const promedio = totalEst > 0 ? Math.round(sumaPromedios / totalEst) : 0
        const reprobados = totalEst - aprobados

        return {
          ...g,
          promedio,
          aprobados,
          reprobados,
        }
      })
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es', {
          numeric: true,
          sensitivity: 'base',
        })
      )
  }, [seccionActiva, estudiantes, tareas, mapaNotasGlobal])

  const seccionObj = SECCIONES.find((s) => s.id === seccionActiva) ?? null

  const grupoSeleccionado = useMemo(() => {
    if (!gradoActivo) return null
    const objetivo = claveGrado(gradoActivo)
    return resumenGrados.find((g) => claveGrado(g.nombre) === objetivo) ?? null
  }, [gradoActivo, resumenGrados])

  const materiasDelGrado = useMemo(() => {
    if (!grupoSeleccionado) return []
    return Array.from(
      new Set(
        grupoSeleccionado.tareas
          .map((t) => t.materia?.trim())
          .filter((m): m is string => Boolean(m))
      )
    ).sort((a, b) => a.localeCompare(b, 'es'))
  }, [grupoSeleccionado])

  // Cálculo detallado para Vista 3 (Bloque individual o Promedio General)
  const detalleGrado = useMemo(() => {
    if (!grupoSeleccionado || !seccionActiva) {
      return {
        filas: [],
        punteoAsignado: 0,
        promedio: 0,
        aprobados: 0,
        reprobados: 0,
      }
    }

    const esGeneral = seccionActiva === 'general'
    const tareasPorMateria =
      materiaActiva === 'todas'
        ? grupoSeleccionado.tareas
        : grupoSeleccionado.tareas.filter((t) => t.materia === materiaActiva)

    const tareasBloqueActual = esGeneral
      ? tareasPorMateria
      : tareasPorMateria.filter(
          (t) => Number(t.bloque ?? 1) === Number(seccionActiva)
        )

    const punteoAsignado = tareasBloqueActual.reduce(
      (acc, t) => acc + Number(t.punteo || 0),
      0
    )

    const q = busqueda.trim().toLowerCase()
    const filas = grupoSeleccionado.estudiantes
      .filter((est) => {
        if (!q) return true
        const texto =
          `${est.apellidos} ${est.nombres} ${est.codigo_personal ?? ''}`.toLowerCase()
        return texto.includes(q)
      })
      .map((est) => {
        const b1 = calcularNotaBloque(est.id, tareasPorMateria, 1)
        const b2 = calcularNotaBloque(est.id, tareasPorMateria, 2)
        const b3 = calcularNotaBloque(est.id, tareasPorMateria, 3)
        const b4 = calcularNotaBloque(est.id, tareasPorMateria, 4)

        const acumulado = esGeneral
          ? Number(((b1 + b2 + b3 + b4) / 4).toFixed(2))
          : calcularNotaBloque(est.id, tareasPorMateria, Number(seccionActiva))

        const aprobado = acumulado >= 61

        return {
          ...est,
          tareasCount: tareasBloqueActual.length,
          b1,
          b2,
          b3,
          b4,
          acumulado,
          aprobado,
        }
      })

    const aprobados = filas.filter((f) => f.aprobado).length
    const reprobados = filas.length - aprobados
    const promedio =
      filas.length > 0
        ? Math.round(
            filas.reduce((acc, f) => acc + f.acumulado, 0) / filas.length
          )
        : 0

    return { filas, punteoAsignado, promedio, aprobados, reprobados }
  }, [
    grupoSeleccionado,
    seccionActiva,
    materiaActiva,
    busqueda,
    mapaNotasGlobal,
  ])

  // =========================================================================
  // VISTA 3: Cuadro de Notas del Grado dentro del Bloque / Promedio General
  // =========================================================================
  if (seccionObj && grupoSeleccionado) {
    const esGeneral = seccionObj.id === 'general'
    const fechaImpresion = new Date().toLocaleDateString('es-GT', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })
    function exportarNotasCsv() {
      if (detalleGrado.filas.length === 0) return

      const encabezados = esGeneral
        ? [
            'No.',
            'Código Personal',
            'Apellidos',
            'Nombres',
            'Bloque I',
            'Bloque II',
            'Bloque III',
            'Bloque IV',
            'Promedio Final',
            'Estado',
          ]
        : [
            'No.',
            'Código Personal',
            'Apellidos',
            'Nombres',
            'Tareas Evaluadas',
            `Nota ${seccionObj!.titulo}`,
            'Estado',
          ]

      const filas = detalleGrado.filas.map((f, idx) =>
        esGeneral
          ? [
              idx + 1,
              f.codigo_personal ?? '',
              f.apellidos,
              f.nombres,
              f.b1,
              f.b2,
              f.b3,
              f.b4,
              f.acumulado,
              f.aprobado ? 'Aprobado' : 'Reprobado',
            ]
          : [
              idx + 1,
              f.codigo_personal ?? '',
              f.apellidos,
              f.nombres,
              f.tareasCount,
              f.acumulado,
              f.aprobado ? 'Aprobado' : 'Reprobado',
            ]
      )

      const gradoSlug = claveGrado(grupoSeleccionado!.nombre).replace(/\s+/g, '_')
      const materiaSlug =
        materiaActiva === 'todas'
          ? 'todas'
          : claveGrado(materiaActiva).replace(/\s+/g, '_')

      descargarCsv(
        `notas_${gradoSlug}_bloque_${seccionObj!.id}_${materiaSlug}.csv`,
        encabezados,
        filas
      )
    }

    return (
      <div className="space-y-6 print:space-y-0">
        {/* Barra superior de navegación (oculta al imprimir) */}
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between print:hidden">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                setGradoActivo(null)
                setMateriaActiva('todas')
                setBusqueda('')
              }}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
              aria-label="Volver a grados"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200/70">
                  {seccionObj.titulo}
                </span>
                <span className="tabular-nums text-xs font-medium text-slate-500">
                  {grupoSeleccionado.estudiantes.length} estudiantes
                </span>
              </div>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {grupoSeleccionado.nombre}
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <BookOpen className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={materiaActiva}
                onChange={(e) => setMateriaActiva(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-600 focus:bg-white"
              >
                <option value="todas">Todas las materias</option>
                {materiasDelGrado.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative flex-1 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                placeholder="Buscar estudiante..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10 sm:w-52"
              />
            </div>

<button
              type="button"
              onClick={exportarNotasCsv}
              disabled={detalleGrado.filas.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-100 disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-emerald-600" />
              <span>Exportar Excel</span>
            </button>
            
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-slate-800"
            >
              <Printer className="h-4 w-4" />
              <span>Imprimir boleta</span>
            </button>
          </div>
        </div>

        {/* Alerta de tope 100 pts (solo bloques individuales) */}
        {!esGeneral &&
          detalleGrado.punteoAsignado > 100 &&
          materiaActiva !== 'todas' && (
            <div className="flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 print:hidden">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Las tareas de {seccionObj.titulo} en {materiaActiva} (
                {grupoSeleccionado.nombre}) suman{' '}
                <strong className="tabular-nums">
                  {detalleGrado.punteoAsignado} pts
                </strong>
                . Se aplica un tope máximo de 100 pts por bloque.
              </span>
            </div>
          )}

        {/* 4 KPIs del grado (ocultos al imprimir) */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
          <div className="rounded-3xl bg-gradient-to-br from-slate-800 to-[#0f172a] p-5 text-white shadow-md">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              {esGeneral ? 'Promedio Anual' : `Promedio ${seccionObj.titulo}`}
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold">
              {detalleGrado.promedio}{' '}
              <span className="text-sm font-normal text-white/60">/ 100</span>
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-600 p-5 text-white shadow-md">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              Aprobados (≥ 61)
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold">
              {detalleGrado.aprobados}
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-rose-500 to-red-600 p-5 text-white shadow-md">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              Reprobados (&lt; 61)
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold">
              {detalleGrado.reprobados}
            </p>
          </div>

          <div className="rounded-3xl bg-gradient-to-br from-blue-600 to-blue-700 p-5 text-white shadow-md">
            <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
              {esGeneral ? 'Bloques Evaluados' : 'Puntos Asignados'}
            </p>
            <p className="tabular-nums mt-2 text-3xl font-extrabold">
              {esGeneral ? '4' : detalleGrado.punteoAsignado}{' '}
              <span className="text-sm font-normal text-white/70">
                {esGeneral ? 'bloques' : 'pts'}
              </span>
            </p>
          </div>
        </div>

        {/* ============================================================ */}
        {/* ENCABEZADO OFICIAL SOLO PARA IMPRESIÓN                       */}
        {/* ============================================================ */}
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
                {INSTITUCION.subtitulo} · {seccionObj.titulo}
              </p>
              <p className="mt-1 text-[11px] text-slate-600">
                Grado: <strong>{grupoSeleccionado.nombre}</strong> · Materia:{' '}
                <strong>
                  {materiaActiva === 'todas'
                    ? 'Consolidado General'
                    : materiaActiva}
                </strong>{' '}
                · Fecha: {fechaImpresion}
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

        {/* Tabla Consolidada */}
        <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs print:overflow-visible print:rounded-none print:border-none print:shadow-none">
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-4 print:hidden">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-bold text-slate-900">
                {seccionObj.titulo} · {grupoSeleccionado.nombre}
              </h3>
            </div>
            <Link
              href="/dashboard/tareas"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Ir a calificar tareas →
            </Link>
          </div>

          <div className="overflow-x-auto print:overflow-visible">
            <table className="w-full text-left text-sm print:text-[11px]">
              <thead className="border-b border-slate-200 bg-slate-50/50 text-xs font-semibold uppercase tracking-wider text-slate-500 print:table-header-group print:border-slate-400 print:bg-white print:text-[10px] print:text-slate-800">
                <tr>
                  <th className="hidden print:table-cell print:px-2 print:py-1">
                    No.
                  </th>
                  <th className="px-6 py-3.5 print:px-2 print:py-1">
                    Estudiante
                  </th>
                  {esGeneral ? (
                    <>
                      <th className="px-3 py-3.5 text-center print:px-1.5 print:py-1">
                        Bloque I
                      </th>
                      <th className="px-3 py-3.5 text-center print:px-1.5 print:py-1">
                        Bloque II
                      </th>
                      <th className="px-3 py-3.5 text-center print:px-1.5 print:py-1">
                        Bloque III
                      </th>
                      <th className="px-3 py-3.5 text-center print:px-1.5 print:py-1">
                        Bloque IV
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-3.5 text-center print:px-2 print:py-1">
                        Tareas
                      </th>
                      <th className="px-6 py-3.5 print:hidden">
                        Progreso (100 pts)
                      </th>
                    </>
                  )}
                  <th className="px-4 py-3.5 text-right print:px-2 print:py-1">
                    {esGeneral ? 'Promedio Final' : 'Nota Bloque'}
                  </th>
                  <th className="px-6 py-3.5 text-right print:px-2 print:py-1">
                    Estado
                  </th>
                  <th className="px-6 py-3.5 text-right print:hidden">
                    Boleta
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 print:divide-slate-200">
                {detalleGrado.filas.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-6 py-10 text-center text-slate-500"
                    >
                      No hay estudiantes para mostrar en este grado.
                    </td>
                  </tr>
                ) : (
                  detalleGrado.filas.map((f, index) => (
                    <tr
                      key={f.id}
                      className="transition hover:bg-slate-50/70 print:break-inside-avoid"
                    >
                      <td className="tabular-nums hidden text-slate-600 print:table-cell print:px-2 print:py-1">
                        {index + 1}
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-900 print:px-2 print:py-1 print:font-medium">
                        {f.apellidos}, {f.nombres}
                        {f.codigo_personal && (
                          <span className="tabular-nums block font-mono text-xs font-normal text-slate-500 print:hidden">
                            {f.codigo_personal}
                          </span>
                        )}
                      </td>

                      {esGeneral ? (
                        <>
                          <td className="tabular-nums px-3 py-3.5 text-center text-slate-700 print:px-1.5 print:py-1">
                            {f.b1}
                          </td>
                          <td className="tabular-nums px-3 py-3.5 text-center text-slate-700 print:px-1.5 print:py-1">
                            {f.b2}
                          </td>
                          <td className="tabular-nums px-3 py-3.5 text-center text-slate-700 print:px-1.5 print:py-1">
                            {f.b3}
                          </td>
                          <td className="tabular-nums px-3 py-3.5 text-center text-slate-700 print:px-1.5 print:py-1">
                            {f.b4}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="tabular-nums px-4 py-3.5 text-center text-slate-600 print:px-2 print:py-1 print:text-slate-900">
                            {f.tareasCount}
                          </td>
                          <td className="px-6 py-3.5 print:hidden">
                            <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${
                                  f.aprobado ? 'bg-emerald-500' : 'bg-red-500'
                                }`}
                                style={{ width: `${f.acumulado}%` }}
                              />
                            </div>
                          </td>
                        </>
                      )}

                      <td className="tabular-nums px-4 py-3.5 text-right text-base font-bold text-slate-900 print:px-2 print:py-1 print:text-[11px]">
                        {f.acumulado} pts
                      </td>
                      <td className="px-6 py-3.5 text-right print:px-2 print:py-1">
                        {f.aprobado ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 print:bg-transparent print:p-0 print:text-[11px] print:text-slate-900">
                            <CheckCircle2 className="h-3.5 w-3.5 print:hidden" />
                            Aprobado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-800 print:bg-transparent print:p-0 print:text-[11px] print:text-slate-900">
                            <XCircle className="h-3.5 w-3.5 print:hidden" />
                            Reprobado
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right print:hidden">
                        <Link
                          href={`/dashboard/notas/${f.id}`}
                          className="inline-flex items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-600 hover:bg-blue-50/40 hover:text-blue-700"
                        >
                          Ver boleta
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PIE DE FIRMAS SOLO PARA IMPRESIÓN */}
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
                Firma del Padre de Familia
              </p>
              <p className="text-[10px] text-slate-500">De recibido</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // =========================================================================
  // VISTA 2: Grados dentro del Bloque / Promedio General seleccionado
  // =========================================================================
  if (seccionObj) {
    return (
      <section className="space-y-5">
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => {
                setSeccionActiva(null)
                setGradoActivo(null)
              }}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
              aria-label="Volver a bloques"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-blue-700 ring-1 ring-blue-200/70">
                {seccionObj.etiqueta}
              </span>
              <h2 className="mt-0.5 text-xl font-bold tracking-tight text-slate-900">
                {seccionObj.titulo} · Grados
              </h2>
            </div>
          </div>

          <span className="tabular-nums inline-flex items-center gap-1.5 self-start rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 sm:self-auto">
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
            {resumenGrados.map((grupo) => (
              <button
                key={claveGrado(grupo.nombre)}
                type="button"
                onClick={() => setGradoActivo(grupo.nombre)}
                className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${seccionObj.gradiente} p-6 text-left text-white shadow-lg ${seccionObj.sombra} transition-all duration-200 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/30`}
              >
                <div
                  className={`pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full ${seccionObj.burbuja} blur-xl transition-transform duration-300 group-hover:scale-125`}
                />

                <div className="relative flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                      {seccionObj.titulo}
                    </p>
                    <h3 className="mt-1 truncate text-xl font-extrabold tracking-tight">
                      {grupo.nombre}
                    </h3>
                  </div>
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner ring-1 ring-white/30">
                    <GraduationCap className="h-5 w-5 text-white" />
                  </div>
                </div>

                <div className="relative mt-5 flex items-baseline gap-2">
                  <span className="tabular-nums text-4xl font-black tracking-tight">
                    {grupo.promedio}
                  </span>
                  <span className="text-xs font-semibold text-white/85">
                    / 100 pts promedio
                  </span>
                </div>

                <div className="relative mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-3">
                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-0.5 text-white/95">
                      <Users className="h-3 w-3" />
                      {grupo.estudiantes.length} alumnos
                    </span>
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-white">
                      {grupo.aprobados} aprob.
                    </span>
                  </div>

                  <span className="text-xs font-bold text-white/90 transition-transform group-hover:translate-x-1">
                    Abrir cuadro →
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    )
  }

  // =========================================================================
  // VISTA 1: 4 Bloques + Promedio General (5 Secciones Principales)
  // =========================================================================
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Bloques Académicos y Promedio General
          </h2>
          <p className="text-xs text-slate-500">
            {esDirector
              ? 'Selecciona un bloque o el promedio general para consultar los grados'
              : 'Selecciona un bloque para gestionar las notas de tus grados asignados'}
          </p>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {resumenSecciones.map((sec) => {
          const esGeneral = sec.id === 'general'
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSeccionActiva(sec.id)}
              className={`group relative overflow-hidden rounded-3xl bg-gradient-to-br ${sec.gradiente} p-6 text-left text-white shadow-lg ${sec.sombra} transition-all duration-200 hover:-translate-y-1 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-blue-500/30 ${
                esGeneral ? 'sm:col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div
                className={`pointer-events-none absolute -right-6 -bottom-6 h-28 w-28 rounded-full ${sec.burbuja} blur-xl transition-transform duration-300 group-hover:scale-125`}
              />

              <div className="relative flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {sec.etiqueta}
                  </span>
                  <h3 className="mt-2 text-2xl font-extrabold tracking-tight">
                    {sec.titulo}
                  </h3>
                  <p className="mt-0.5 text-xs text-white/80">{sec.subtitulo}</p>
                </div>

                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner ring-1 ring-white/30">
                  {esGeneral ? (
                    <Trophy className="h-5 w-5 text-white" />
                  ) : (
                    <Award className="h-5 w-5 text-white" />
                  )}
                </div>
              </div>

              <div className="relative mt-5 flex items-baseline gap-2">
                <span className="tabular-nums text-4xl font-black tracking-tight">
                  {sec.promedio}
                </span>
                <span className="text-xs font-semibold text-white/85">
                  / 100 pts promedio
                </span>
              </div>

              <div className="relative mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs">
                <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[11px] font-semibold text-white/95">
                  {esGeneral
                    ? `${sec.aprobados}/${estudiantes.length} aprobados`
                    : `${sec.tareasCount} tareas evaluadas`}
                </span>
                <span className="font-bold text-white/90 transition-transform group-hover:translate-x-1">
                  Ver grados →
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}