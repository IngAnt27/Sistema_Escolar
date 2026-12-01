import { redirect } from 'next/navigation'
import { Award } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  NotasPorGrado,
  type EntregaNota,
  type EstudianteNota,
  type TareaNota,
} from '../../../components/notas/NotasPorGrado'
import { BotonExportarCsv } from '@/components/ui/BotonExportarCsv'

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

export default async function NotasPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol, grados_asignados')
    .eq('id', user.id)
    .single()

  const rol = perfil?.rol ?? 'docente'
  const esDirector = rol === 'director'
  const gradosAsignados = (perfil?.grados_asignados ?? []) as string[]

  const [{ data: estudiantes }, { data: tareas }, { data: entregas }] =
    await Promise.all([
      supabase
        .from('estudiantes')
        .select('id, codigo_personal, nombres, apellidos, grado')
        .eq('activo', true)
        .order('apellidos', { ascending: true }),
      supabase
        .from('tareas')
        .select('id, titulo, materia, grado, punteo, bloque')
        .order('fecha_entrega', { ascending: true }),
      supabase
        .from('entregas_tareas')
        .select('tarea_id, estudiante_id, entregada, nota_obtenida'),
    ])

  const todosEstudiantes = (estudiantes ?? []) as EstudianteNota[]
  const todasTareas = (tareas ?? []) as TareaNota[]
  const listaEntregas = (entregas ?? []) as EntregaNota[]

  const estudiantesVisibles = esDirector
    ? todosEstudiantes
    : todosEstudiantes.filter((e) =>
        gradosAsignados.some((g) => claveGrado(g) === claveGrado(e.grado ?? ''))
      )

  const tareasVisibles = esDirector
    ? todasTareas
    : todasTareas.filter((t) =>
        gradosAsignados.some((g) => claveGrado(g) === claveGrado(t.grado ?? ''))
      )

  // Preparar consolidado para Exportar Excel
  const mapaTareas = new Map(tareasVisibles.map((t) => [t.id, t]))
  const mapaNotas = new Map<string, number>()

  for (const ent of listaEntregas) {
    const tarea = mapaTareas.get(ent.tarea_id)
    const notaFinal =
      Number(ent.nota_obtenida) > 0
        ? Number(ent.nota_obtenida)
        : ent.entregada && tarea
          ? Number(tarea.punteo)
          : 0
    mapaNotas.set(`${ent.estudiante_id}_${ent.tarea_id}`, notaFinal)
  }

  const tareasPorGrado = new Map<string, TareaNota[]>()
  for (const t of tareasVisibles) {
    const c = claveGrado(t.grado ?? '')
    if (!tareasPorGrado.has(c)) tareasPorGrado.set(c, [])
    tareasPorGrado.get(c)!.push(t)
  }

  function calcularNotaBloque(
    estudianteId: string,
    tareasGrado: TareaNota[],
    bloqueNum: number
  ): number {
    const sumaBruta = tareasGrado
      .filter((t) => Number(t.bloque ?? 1) === bloqueNum)
      .reduce(
        (acc, t) => acc + (mapaNotas.get(`${estudianteId}_${t.id}`) ?? 0),
        0
      )
    return Math.min(100, Number(sumaBruta.toFixed(2)))
  }

  const fechaHoy = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guatemala',
  }).format(new Date())

  const filasNotasExcel = estudiantesVisibles.map((est, idx) => {
    const tGrado = tareasPorGrado.get(claveGrado(est.grado ?? '')) ?? []
    const b1 = calcularNotaBloque(est.id, tGrado, 1)
    const b2 = calcularNotaBloque(est.id, tGrado, 2)
    const b3 = calcularNotaBloque(est.id, tGrado, 3)
    const b4 = calcularNotaBloque(est.id, tGrado, 4)
    const promedio = Number(((b1 + b2 + b3 + b4) / 4).toFixed(2))

    return [
      idx + 1,
      est.codigo_personal ?? '',
      est.apellidos,
      est.nombres,
      est.grado ?? '',
      b1,
      b2,
      b3,
      b4,
      promedio,
      promedio >= 61 ? 'Aprobado' : 'Reprobado',
    ]
  })

  return (
    <div className="mx-auto max-w-7xl space-y-7 print:space-y-0">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print:hidden">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Cuadro de Notas
            </h1>
            <span className="hidden items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 sm:inline-flex">
              <Award className="h-3.5 w-3.5 text-blue-600" />
              {esDirector ? 'Todos los grados' : 'Mis grados'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Evaluación dividida en 4 bloques y consolidado de promedio general
            (mínimo 61 pts)
          </p>
        </div>

        <BotonExportarCsv
          nombreArchivo={`cuadro_notas_${fechaHoy}`}
          encabezados={[
            'No.',
            'Código Personal',
            'Apellidos',
            'Nombres',
            'Grado',
            'Bloque I',
            'Bloque II',
            'Bloque III',
            'Bloque IV',
            'Promedio General',
            'Estado',
          ]}
          filas={filasNotasExcel}
        />
      </div>

      <NotasPorGrado
        estudiantes={estudiantesVisibles}
        tareas={tareasVisibles}
        entregas={listaEntregas}
        rol={rol}
      />
    </div>
  )
}