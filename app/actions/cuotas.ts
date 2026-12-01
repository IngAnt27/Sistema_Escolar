'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const cuotaItemSchema = z.object({
  grado: z.string().trim().min(1),
  cuota_inscripcion: z.coerce.number().min(0),
  cuota_colegiatura: z.coerce.number().min(0),
  cuota_examen: z.coerce.number().min(0),
})

const guardarCuotasSchema = z.array(cuotaItemSchema).min(1)

export type CuotaGradoInput = z.infer<typeof cuotaItemSchema>

export async function guardarCuotasPorGrado(cuotas: CuotaGradoInput[]) {
  const validacion = guardarCuotasSchema.safeParse(cuotas)
  if (!validacion.success) {
    return { error: 'Revisa los montos ingresados. No pueden ser negativos.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Sesión expirada. Inicia sesión nuevamente.' }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol')
    .eq('id', user.id)
    .single()

  if (perfil?.rol !== 'director') {
    return { error: 'Solo Dirección puede configurar las tarifas.' }
  }

  const filas = validacion.data.map((c) => ({
    grado: c.grado,
    cuota_inscripcion: c.cuota_inscripcion,
    cuota_colegiatura: c.cuota_colegiatura,
    cuota_examen: c.cuota_examen,
    updated_at: new Date().toISOString(),
  }))

  const { error } = await supabase
    .from('configuracion_cuotas')
    .upsert(filas, { onConflict: 'grado' })

 if (error) {
    return { error: `Error Supabase: ${error.message}` }
  }

  await supabase.from('auditoria_logs').insert({
    usuario_id: user.id,
    accion: 'CONFIGURAR_CUOTAS',
    tabla: 'configuracion_cuotas',
    detalles: { grados_actualizados: filas.length },
  })

  revalidatePath('/dashboard/pagos')
  return { ok: true }
}

const becaSchema = z.object({
  estudiante_id: z.string().uuid(),
  porcentaje_beca: z.coerce.number().int().min(0).max(100),
})

export async function actualizarBecaEstudiante(
  estudiante_id: string,
  porcentaje_beca: number
) {
  const validacion = becaSchema.safeParse({ estudiante_id, porcentaje_beca })
  if (!validacion.success) {
    return { error: 'El porcentaje de beca debe estar entre 0 y 100.' }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return { error: 'Sesión expirada. Inicia sesión nuevamente.' }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol')
    .eq('id', user.id)
    .single()

  if (perfil?.rol !== 'director') {
    return { error: 'Solo Dirección puede asignar becas.' }
  }

  const { error } = await supabase
    .from('estudiantes')
    .update({ porcentaje_beca: validacion.data.porcentaje_beca })
    .eq('id', validacion.data.estudiante_id)

  if (error) {
    return { error: `Error Supabase: ${error.message}` }
  }

  await supabase.from('auditoria_logs').insert({
    usuario_id: user.id,
    accion: 'ASIGNAR_BECA',
    tabla: 'estudiantes',
    registro_id: validacion.data.estudiante_id,
    detalles: { porcentaje_beca: validacion.data.porcentaje_beca },
  })

  revalidatePath('/dashboard/pagos')
  revalidatePath('/dashboard/estudiantes')
  return { ok: true }
}