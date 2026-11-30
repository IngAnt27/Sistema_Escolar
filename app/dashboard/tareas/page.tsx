import { redirect } from 'next/navigation'
import { ClipboardList } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  TareasPorGrado,
  type TareaItem,
} from '@/components/tareas/TareasPorGrado'

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function deduplicarGrados(grados: (string | null | undefined)[]): string[] {
  const vistos = new Set<string>()
  const resultado: string[] = []
  for (const raw of grados) {
    const limpio = raw?.trim()
    if (!limpio) continue
    const clave = claveGrado(limpio)
    if (!vistos.has(clave)) {
      vistos.add(clave)
      resultado.push(limpio)
    }
  }
  return resultado.sort((a, b) =>
    a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })
  )
}

export default async function TareasPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol, grados_asignados, curso')
    .eq('id', user.id)
    .single()

  const rol = perfil?.rol ?? 'docente'
  const esDirector = rol === 'director'
  const gradosAsignados = deduplicarGrados(
    (perfil?.grados_asignados ?? []) as string[]
  )
  const cursoDocente = perfil?.curso?.trim() ?? ''

  const [{ data: tareasData }, { data: estudiantesGrados }] = await Promise.all(
    [
      supabase
        .from('tareas')
        .select('*')
        .order('fecha_entrega', { ascending: true }),
      esDirector
        ? supabase.from('estudiantes').select('grado')
        : Promise.resolve({ data: [] as { grado: string | null }[] }),
    ]
  )
  

  const todasLasTareas = (tareasData ?? []) as TareaItem[]

  const gradosDisponibles = esDirector
    ? deduplicarGrados((estudiantesGrados ?? []).map((e) => e.grado))
    : gradosAsignados

  const tareasVisibles = esDirector
    ? todasLasTareas
    : todasLasTareas.filter((t) =>
        gradosAsignados.some((g) => claveGrado(g) === claveGrado(t.grado ?? ''))
      )

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Gestión de Tareas
            </h1>
            <span className="hidden items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 sm:inline-flex">
              <ClipboardList className="h-3.5 w-3.5 text-blue-600" />
              {esDirector ? 'Todos los grados' : 'Mis grados'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Organiza y consulta las tareas asignadas separadas por grado
          </p>
        </div>
      </div>

      <TareasPorGrado
        tareas={tareasVisibles}
        gradosDisponibles={gradosDisponibles}
        rol={rol}
        usuarioId={user.id}
        cursoDocente={cursoDocente}
      />
    </div>
  )
}