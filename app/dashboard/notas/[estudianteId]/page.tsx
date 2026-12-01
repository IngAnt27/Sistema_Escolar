import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ArrowLeft, CheckCircle2, XCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { BotonImprimirBoleta } from '@/components/notas/BotonImprimirBoleta'

const INSTITUCION = {
  nombre: 'COLEGIO / INSTITUTO KORA',
  direccion: 'Guatemala · Ministerio de Educación',
  logoInstitucion: '/logo-institucion.png',
  logoMineduc: '/logo-mineduc.png',
}

const NOTA_MINIMA = 61
const BLOQUES = [1, 2, 3, 4] as const

interface PageProps {
  params: Promise<{ estudianteId: string }>
}

interface ResumenCursoBloques {
  materia: string
  bloques: Record<1 | 2 | 3 | 4, number | null>
  promedio: number
  aprobado: boolean
}

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function normalizarBloque(valor: unknown): 1 | 2 | 3 | 4 {
  const num = Number(valor)
  if (num === 2 || num === 3 || num === 4) return num
  return 1
}

export default async function BoletaEstudiantePage({ params }: PageProps) {
  const { estudianteId } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // 1. Verificar perfil y permisos
  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol, grados_asignados')
    .eq('id', user.id)
    .single<{ rol: string; grados_asignados: string[] | null }>()

  if (!perfil || !['director', 'docente'].includes(perfil.rol)) {
    redirect('/dashboard')
  }

  // 2. Obtener datos del estudiante
  const { data: estudiante } = await supabase
    .from('estudiantes')
    .select('id, codigo_personal, nombres, apellidos, grado, ciclo_escolar')
    .eq('id', estudianteId)
    .single()

  if (!estudiante) redirect('/dashboard/notas')

  // Respaldo en servidor: docente solo ve boletas de sus grados asignados
  if (perfil.rol === 'docente') {
    const gradosAsignados = perfil.grados_asignados ?? []
    const tieneAcceso = gradosAsignados.some(
      (g) => claveGrado(g) === claveGrado(estudiante.grado ?? '')
    )
    if (!tieneAcceso) redirect('/dashboard/notas')
  }

  // 3. Obtener tareas del grado (con bloque), entregas y asistencias
  const [{ data: tareas }, { data: entregas }, { data: asistencias }] =
    await Promise.all([
      supabase
        .from('tareas')
        .select('id, materia, punteo, bloque')
        .eq('grado', estudiante.grado),
      supabase
        .from('entregas_tareas')
        .select('tarea_id, entregada, nota_obtenida')
        .eq('estudiante_id', estudiante.id),
      supabase
        .from('asistencias')
        .select('estado')
        .eq('estudiante_id', estudiante.id),
    ])

  const listaTareas = tareas ?? []
  const mapaEntregas = new Map((entregas ?? []).map((e) => [e.tarea_id, e]))

  // 4. Agrupar por materia y bloque (1 al 4)
  const cursosMap = new Map<
    string,
    Record<1 | 2 | 3 | 4, { tieneTareas: boolean; obtenido: number }>
  >()

  for (const t of listaTareas) {
    const materia = t.materia?.trim() || 'Sin materia'
    const bloque = normalizarBloque(t.bloque)

    const actual = cursosMap.get(materia) ?? {
      1: { tieneTareas: false, obtenido: 0 },
      2: { tieneTareas: false, obtenido: 0 },
      3: { tieneTareas: false, obtenido: 0 },
      4: { tieneTareas: false, obtenido: 0 },
    }

    const ent = mapaEntregas.get(t.id)
    const punteoTarea = Number(t.punteo || 0)

    const notaTarea =
      ent && Number(ent.nota_obtenida) > 0
        ? Number(ent.nota_obtenida)
        : ent?.entregada
          ? punteoTarea
          : 0

    actual[bloque] = {
      tieneTareas: true,
      obtenido: actual[bloque].obtenido + notaTarea,
    }

    cursosMap.set(materia, actual)
  }

  const cursos: ResumenCursoBloques[] = Array.from(cursosMap.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([materia, datosBloques]) => {
      const bloques: Record<1 | 2 | 3 | 4, number | null> = {
        1: datosBloques[1].tieneTareas
          ? Math.min(100, Math.round(datosBloques[1].obtenido))
          : null,
        2: datosBloques[2].tieneTareas
          ? Math.min(100, Math.round(datosBloques[2].obtenido))
          : null,
        3: datosBloques[3].tieneTareas
          ? Math.min(100, Math.round(datosBloques[3].obtenido))
          : null,
        4: datosBloques[4].tieneTareas
          ? Math.min(100, Math.round(datosBloques[4].obtenido))
          : null,
      }

      const notasEvaluadas = BLOQUES.map((b) => bloques[b]).filter(
        (n): n is number => n !== null
      )

      const promedio =
        notasEvaluadas.length > 0
          ? Math.round(
              notasEvaluadas.reduce((acc, n) => acc + n, 0) /
                notasEvaluadas.length
            )
          : 0

      return {
        materia,
        bloques,
        promedio,
        aprobado: promedio >= NOTA_MINIMA,
      }
    })

  // 5. Métricas generales
  const cursosAprobados = cursos.filter((c) => c.aprobado).length
  const promedioGeneral =
    cursos.length > 0
      ? Math.round(
          cursos.reduce((acc, c) => acc + c.promedio, 0) / cursos.length
        )
      : 0

  const listaAsistencias = asistencias ?? []
  const diasAsistidos = listaAsistencias.filter(
    (a) => a.estado === 'presente' || a.estado === 'tarde'
  ).length
  const porcentajeAsistencia =
    listaAsistencias.length > 0
      ? Math.round((diasAsistidos / listaAsistencias.length) * 100)
      : 100

  const cicloEscolar = estudiante.ciclo_escolar ?? new Date().getFullYear()
  const fechaEmision = new Date().toLocaleDateString('es-GT', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      {/* Barra superior de acciones (oculta al imprimir) */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          href="/dashboard/notas"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-[#4338CA]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Volver al cuadro de notas
        </Link>
        <BotonImprimirBoleta />
      </div>

      {/* Hoja de Boleta */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-xs sm:p-8 print:rounded-none print:border-none print:p-0 print:shadow-none">
        {/* Encabezado Institucional */}
        <div className="flex items-center justify-between gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={INSTITUCION.logoInstitucion}
            alt="Logo institución"
            className="h-16 w-16 shrink-0 object-contain sm:h-20 sm:w-20"
          />

          <div className="text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
              República de Guatemala · Ministerio de Educación
            </p>
            <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              {INSTITUCION.nombre}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500">
              {INSTITUCION.direccion} · Emisión: {fechaEmision}
            </p>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={INSTITUCION.logoMineduc}
            alt="Logo MINEDUC"
            className="h-16 w-20 shrink-0 object-contain sm:h-20 sm:w-24"
          />
        </div>

        {/* Línea divisoria y barra de título */}
        <div className="mt-5 border-t-2 border-[#4338CA] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-extrabold uppercase tracking-tight text-slate-900">
              Boleta de Calificaciones
            </h2>
            <div className="flex items-center gap-2.5">
              <span className="rounded-full bg-[#4338CA] px-4 py-1 text-xs font-bold uppercase tracking-wider text-white">
                Ciclo Escolar {cicloEscolar}
              </span>
            </div>
          </div>
        </div>

        {/* Tarjeta de datos del estudiante */}
        <div className="mt-5 grid grid-cols-2 gap-x-8 gap-y-3 rounded-2xl bg-[#F4F5FA] px-6 py-4 print:border print:border-slate-200">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Estudiante
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              {estudiante.apellidos}, {estudiante.nombres}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Código Personal
            </p>
            <p className="tabular-nums mt-0.5 font-mono text-sm font-bold text-slate-900">
              {estudiante.codigo_personal}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Grado y Sección
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900">
              {estudiante.grado}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Estado General
            </p>
            <p
              className={`mt-0.5 text-sm font-bold ${
                cursos.length > 0 && cursosAprobados === cursos.length
                  ? 'text-emerald-700'
                  : 'text-slate-900'
              }`}
            >
              {cursos.length === 0
                ? 'Sin calificaciones'
                : cursosAprobados === cursos.length
                  ? 'Aprobado en todos los cursos'
                  : `${cursos.length - cursosAprobados} curso(s) por recuperar`}
            </p>
          </div>
        </div>

        {/* Tabla Consolidada de 4 Bloques */}
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#4338CA] text-xs font-bold text-white">
                <th className="px-4 py-3">Área / Curso</th>
                <th className="px-3 py-3 text-center">Bloque I</th>
                <th className="px-3 py-3 text-center">Bloque II</th>
                <th className="px-3 py-3 text-center">Bloque III</th>
                <th className="px-3 py-3 text-center">Bloque IV</th>
                <th className="px-3 py-3 text-center">Promedio</th>
                <th className="px-4 py-3 text-center">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cursos.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-8 text-center text-xs text-slate-500"
                  >
                    Aún no hay cursos con tareas registradas para{' '}
                    {estudiante.grado}.
                  </td>
                </tr>
              ) : (
                cursos.map((c, idx) => (
                  <tr
                    key={c.materia}
                    className={idx % 2 === 1 ? 'bg-[#F4F5FA]' : 'bg-white'}
                  >
                    <td className="px-4 py-2.5 font-semibold capitalize text-slate-900">
                      {c.materia}
                    </td>

                    {BLOQUES.map((b) => {
                      const nota = c.bloques[b]
                      return (
                        <td
                          key={b}
                          className={`tabular-nums px-3 py-2.5 text-center font-medium ${
                            nota === null
                              ? 'text-slate-400'
                              : nota < NOTA_MINIMA
                                ? 'font-bold text-rose-600'
                                : 'text-slate-700'
                          }`}
                        >
                          {nota === null ? '—' : nota}
                        </td>
                      )
                    })}

                    <td
                      className={`tabular-nums px-3 py-2.5 text-center font-extrabold ${
                        c.aprobado ? 'text-[#4338CA]' : 'text-rose-600'
                      }`}
                    >
                      {c.promedio}
                    </td>

                    <td className="px-4 py-2.5 text-center">
                      {c.aprobado ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 print:bg-transparent">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Aprobado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 print:bg-transparent">
                          <XCircle className="h-3.5 w-3.5" />
                          Reprobado
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 4 Tarjetas de Resumen Inferior */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#F4F5FA] px-4 py-3.5 print:border print:border-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Promedio General
            </p>
            <p
              className={`tabular-nums mt-1.5 text-2xl font-extrabold ${
                promedioGeneral >= NOTA_MINIMA
                  ? 'text-[#4338CA]'
                  : 'text-rose-600'
              }`}
            >
              {promedioGeneral}
            </p>
          </div>

          <div className="rounded-xl bg-[#F4F5FA] px-4 py-3.5 print:border print:border-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Asistencia
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-slate-900">
              {porcentajeAsistencia}%
            </p>
          </div>

          <div className="rounded-xl bg-[#F4F5FA] px-4 py-3.5 print:border print:border-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Cursos Aprobados
            </p>
            <p className="tabular-nums mt-1.5 text-2xl font-extrabold text-slate-900">
              {cursosAprobados} de {cursos.length}
            </p>
          </div>

          <div className="rounded-xl bg-[#F4F5FA] px-4 py-3.5 print:border print:border-slate-200">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Observaciones
            </p>
            <div className="mt-2 h-6 border-b border-dashed border-slate-300" />
          </div>
        </div>

        {/* Nota de escala */}
        <p className="mt-3 text-[11px] text-slate-400">
          Escala de calificación de 0 a 100 puntos. Nota mínima de aprobación:{' '}
          {NOTA_MINIMA} puntos. Los bloques sin evaluación aparecen marcados con
          &ldquo;—&rdquo;.
        </p>

        {/* Firmas y Sello del Colegio */}
        <div className="mt-12 grid grid-cols-3 items-end gap-6 pt-2 print:break-inside-avoid">
          <div className="text-center">
            <div className="border-t border-slate-900 pt-2 text-xs font-bold text-slate-900">
              Padre, madre o encargado
            </div>
          </div>

          <div className="flex justify-center">
            <div className="flex h-24 w-24 items-center justify-center rounded-full border border-dashed border-slate-300 text-center text-[11px] font-medium leading-tight text-slate-400">
              Sello del
              <br />
              colegio
            </div>
          </div>

          <div className="text-center">
            <div className="border-t border-slate-900 pt-2 text-xs font-bold text-slate-900">
              Director(a)
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}