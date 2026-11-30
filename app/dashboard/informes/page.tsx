import { redirect } from 'next/navigation'
import { FileBarChart2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  InformesPorGrado,
  type AsistenciaRegistro,
  type EstudianteInforme,
  type IncumplimientoRegistro,
  type RangosFechas,
} from '@/components/informes/InformesPorGrado'

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function calcularRangos(): RangosFechas {
  const ahora = new Date()
  const formato = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Guatemala',
  })
  const fin = formato.format(ahora)

  const sem = new Date(ahora)
  sem.setDate(sem.getDate() - 6)

  const mes = new Date(ahora)
  mes.setDate(1)

  const tri = new Date(ahora)
  tri.setMonth(tri.getMonth() - 3)

  return {
    semanal: { inicio: formato.format(sem), fin },
    mensual: { inicio: formato.format(mes), fin },
    trimestral: { inicio: formato.format(tri), fin },
  }
}

export default async function InformesPage() {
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

  const rangos = calcularRangos()

  // Traemos el rango trimestral completo (incluye semanal y mensual)
  const [{ data: estudiantes }, { data: asistencias }, { data: tareas }] =
    await Promise.all([
      supabase
        .from('estudiantes')
        .select('id, codigo_personal, nombres, apellidos, grado')
        .eq('activo', true)
        .order('apellidos', { ascending: true }),
      supabase
        .from('asistencias')
        .select('estudiante_id, estado, fecha')
        .gte('fecha', rangos.trimestral.inicio)
        .lte('fecha', rangos.trimestral.fin),
      supabase
        .from('incumplimientos_tareas')
        .select('estudiante_id, fecha')
        .gte('fecha', rangos.trimestral.inicio)
        .lte('fecha', rangos.trimestral.fin),
    ])

  const todosEstudiantes = (estudiantes ?? []) as EstudianteInforme[]
  const estudiantesVisibles = esDirector
    ? todosEstudiantes
    : todosEstudiantes.filter((est) =>
        gradosAsignados.some(
          (g) => claveGrado(g) === claveGrado(est.grado ?? '')
        )
      )

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <div className="print:hidden"></div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Informes Académicos
          </h1>
          <span className="hidden items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 sm:inline-flex">
            <FileBarChart2 className="h-3.5 w-3.5 text-blue-600" />
            {esDirector ? 'Todos los grados' : 'Mis grados'}
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Asistencia, puntualidad y cumplimiento de tareas organizados por grado
          y período
        </p>
      </div>

      <InformesPorGrado
        estudiantes={estudiantesVisibles}
        asistencias={(asistencias ?? []) as AsistenciaRegistro[]}
        incumplimientos={(tareas ?? []) as IncumplimientoRegistro[]}
        rangos={rangos}
        rol={rol}
      />
    </div>
  )
}