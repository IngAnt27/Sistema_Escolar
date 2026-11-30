import { redirect } from 'next/navigation'
import {
  History,
  Pencil,
  PlusCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import {
  BitacoraViewer,
  type RegistroBitacora,
} from '@/components/bitacora/BitacoraViewer'

export default async function BitacoraPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol')
    .eq('id', user.id)
    .single()

  if (perfil?.rol !== 'director') redirect('/dashboard')

  const { data } = await supabase
    .from('bitacora')
    .select(
      'id, usuario_id, usuario_nombre, usuario_rol, modulo, accion, registro_id, resumen, datos_anteriores, datos_nuevos, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(200)

  const registros = (data ?? []) as RegistroBitacora[]

  const totalCreaciones = registros.filter((r) => r.accion === 'CREAR').length
  const totalEdiciones = registros.filter((r) => r.accion === 'EDITAR').length
  const totalEliminaciones = registros.filter(
    (r) => r.accion === 'ELIMINAR'
  ).length

  const kpis = [
    {
      titulo: 'Eventos Recientes',
      valor: registros.length,
      subtexto: 'Últimos 200 movimientos',
      icon: History,
      gradiente: 'from-slate-800 to-[#0f172a]',
      sombra: 'shadow-slate-900/20',
    },
    {
      titulo: 'Creaciones',
      valor: totalCreaciones,
      subtexto: 'Registros nuevos',
      icon: PlusCircle,
      gradiente: 'from-emerald-500 to-teal-600',
      sombra: 'shadow-emerald-600/20',
    },
    {
      titulo: 'Ediciones',
      valor: totalEdiciones,
      subtexto: 'Modificaciones auditadas',
      icon: Pencil,
      gradiente: 'from-blue-600 to-blue-700',
      sombra: 'shadow-blue-600/20',
    },
    {
      titulo: 'Eliminaciones',
      valor: totalEliminaciones,
      subtexto: 'Registros borrados',
      icon: Trash2,
      gradiente: 'from-rose-500 to-red-600',
      sombra: 'shadow-red-600/20',
    },
  ]

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Bitácora del Sistema
          </h1>
          <span className="hidden items-center gap-1 rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 sm:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            Solo Dirección
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-500">
          Registro inmutable de creaciones, ediciones y eliminaciones realizadas
          en KORA
        </p>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          return (
            <div
              key={kpi.titulo}
              className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${kpi.gradiente} p-5 text-white shadow-lg ${kpi.sombra}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/80">
                    {kpi.titulo}
                  </p>
                  <p className="tabular-nums mt-1.5 text-3xl font-extrabold">
                    {kpi.valor}
                  </p>
                </div>
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 ring-1 ring-white/25">
                  <Icon className="h-5 w-5 text-white" />
                </div>
              </div>
              <p className="mt-3 text-xs text-white/85">{kpi.subtexto}</p>
            </div>
          )
        })}
      </div>

      <BitacoraViewer registros={registros} />
    </div>
  )
}