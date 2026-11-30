import type { SupabaseClient } from '@supabase/supabase-js'

export type ModuloBitacora =
  | 'tareas'
  | 'notas'
  | 'asistencia'
  | 'estudiantes'
  | 'pagos'
  | 'usuarios'

export type AccionBitacora = 'CREAR' | 'EDITAR' | 'ELIMINAR'

interface RegistroBitacoraParams {
  supabase: SupabaseClient
  usuarioId: string
  usuarioNombre: string
  usuarioRol: string
  modulo: ModuloBitacora
  accion: AccionBitacora
  registroId?: string | null
  resumen: string
  datosAnteriores?: Record<string, unknown> | null
  datosNuevos?: Record<string, unknown> | null
}

export async function registrarBitacora({
  supabase,
  usuarioId,
  usuarioNombre,
  usuarioRol,
  modulo,
  accion,
  registroId = null,
  resumen,
  datosAnteriores = null,
  datosNuevos = null,
}: RegistroBitacoraParams) {
  const { error } = await supabase.from('bitacora').insert({
    usuario_id: usuarioId,
    usuario_nombre: usuarioNombre,
    usuario_rol: usuarioRol,
    modulo,
    accion,
    registro_id: registroId,
    resumen,
    datos_anteriores: datosAnteriores,
    datos_nuevos: datosNuevos,
  })

  if (error) {
    console.error('[KORA Bitácora] Error al registrar evento:', error.message)
  }
}