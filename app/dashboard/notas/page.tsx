import { redirect } from 'next/navigation'
import { Award } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  NotasPorGrado,
  type EntregaNota,
  type EstudianteNota,
  type TareaNota,
} from '../../../components/notas/NotasPorGrado'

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

  return (
    <div className="mx-auto max-w-7xl space-y-7 print:space-y-0">
      <div className="print:hidden">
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
          Evaluación dividida en 4 bloques y consolidado de promedio general (mínimo 61 pts)
        </p>
      </div>

      <NotasPorGrado
        estudiantes={estudiantesVisibles}
        tareas={tareasVisibles}
        entregas={(entregas ?? []) as EntregaNota[]}
        rol={rol}
      />
    </div>
  )
}