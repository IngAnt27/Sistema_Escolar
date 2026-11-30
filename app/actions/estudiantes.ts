'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { createClient } from '@/lib/supabase/server'

const estudianteBaseSchema = z.object({
  codigo_personal: z
    .string()
    .trim()
    .min(3, 'El código personal debe tener al menos 3 caracteres.')
    .max(20, 'El código personal es demasiado largo.'),
  nombres: z.string().trim().min(2, 'Ingresa los nombres del estudiante.'),
  apellidos: z.string().trim().min(2, 'Ingresa los apellidos del estudiante.'),
  grado: z.string().trim().min(2, 'Ingresa el grado.'),
  telefono_encargado: z
    .string()
    .trim()
    .regex(
      /^\+502\d{8}$/,
      'El teléfono debe tener el formato +502 seguido de 8 dígitos.'
    ),
  foto_url: z
    .string()
    .trim()
    .url('URL de fotografía inválida.')
    .nullable()
    .optional(),
})

const actualizarEstudianteSchema = estudianteBaseSchema.extend({
  id: z.string().uuid('Identificador de estudiante inválido.'),
})

export type CrearEstudianteInput = z.infer<typeof estudianteBaseSchema>
export type ActualizarEstudianteInput = z.infer<typeof actualizarEstudianteSchema>

interface PerfilAcceso {
  rol: string
  grados_asignados: string[] | null
}

function puedeGestionarGrado(perfil: PerfilAcceso, grado: string): boolean {
  if (perfil.rol === 'director') return true
  if (perfil.rol === 'docente') {
    const grados = (perfil.grados_asignados ?? []).map((g) => g.trim())
    return grados.includes(grado.trim())
  }
  return false
}

async function obtenerUsuarioYPerfil() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { supabase, user: null, perfil: null }
  }

  const { data: perfil } = await supabase
    .from('perfiles')
    .select('rol, grados_asignados')
    .eq('id', user.id)
    .single<PerfilAcceso>()

  return { supabase, user, perfil }
}

export async function crearEstudiante(datos: CrearEstudianteInput) {
  const validacion = estudianteBaseSchema.safeParse(datos)
  if (!validacion.success) {
    return { error: validacion.error.issues[0]?.message || 'Datos inválidos.' }
  }

  const { supabase, user, perfil } = await obtenerUsuarioYPerfil()
  if (!user) {
    return { error: 'Sesión expirada. Inicia sesión nuevamente.' }
  }

  if (!perfil || !['director', 'docente'].includes(perfil.rol)) {
    return { error: 'No tienes permisos para inscribir estudiantes.' }
  }

  if (!puedeGestionarGrado(perfil, validacion.data.grado)) {
    return {
      error: `No tienes asignado el grado "${validacion.data.grado}". Solicita acceso al director.`,
    }
  }

  const { data: nuevoEstudiante, error: errorInsert } = await supabase
    .from('estudiantes')
    .insert({
      ...validacion.data,
      foto_url: validacion.data.foto_url ?? null,
      activo: true,
    })
    .select('id')
    .single()

  if (errorInsert) {
    if (errorInsert.code === '23505') {
      return { error: 'Ya existe un estudiante con ese código personal.' }
    }
    return { error: 'No se pudo guardar el estudiante. Revisa los permisos RLS.' }
  }

  await supabase.from('auditoria_logs').insert({
    usuario_id: user.id,
    accion: 'CREAR_ESTUDIANTE',
    tabla: 'estudiantes',
    registro_id: nuevoEstudiante.id,
    detalles: {
      codigo_personal: validacion.data.codigo_personal,
      grado: validacion.data.grado,
    },
  })

  revalidatePath('/dashboard/estudiantes')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function actualizarEstudiante(datos: ActualizarEstudianteInput) {
  const validacion = actualizarEstudianteSchema.safeParse(datos)
  if (!validacion.success) {
    return { error: validacion.error.issues[0]?.message || 'Datos inválidos.' }
  }

  const { supabase, user, perfil } = await obtenerUsuarioYPerfil()
  if (!user) {
    return { error: 'Sesión expirada. Inicia sesión nuevamente.' }
  }

  if (!perfil || !['director', 'docente'].includes(perfil.rol)) {
    return { error: 'No tienes permisos para editar estudiantes.' }
  }

  // Verificar el estudiante actual para validar acceso tanto al grado origen como al destino
  const { data: estudianteActual, error: errorBusqueda } = await supabase
    .from('estudiantes')
    .select('id, grado, activo, foto_url')
    .eq('id', validacion.data.id)
    .single()

  if (errorBusqueda || !estudianteActual) {
    return { error: 'El estudiante no existe o no tienes acceso a su registro.' }
  }

  if (
    !puedeGestionarGrado(perfil, estudianteActual.grado) ||
    !puedeGestionarGrado(perfil, validacion.data.grado)
  ) {
    return {
      error: 'Solo puedes editar estudiantes pertenecientes a tus grados asignados.',
    }
  }

  const { id, ...camposActualizados } = validacion.data

  const { error: errorUpdate } = await supabase
    .from('estudiantes')
    .update({
      ...camposActualizados,
      foto_url:
        camposActualizados.foto_url !== undefined
          ? camposActualizados.foto_url
          : estudianteActual.foto_url,
    })
    .eq('id', id)

  if (errorUpdate) {
    if (errorUpdate.code === '23505') {
      return { error: 'Ya existe otro estudiante con ese código personal.' }
    }
    return { error: 'No se pudieron actualizar los datos del estudiante.' }
  }

  await supabase.from('auditoria_logs').insert({
    usuario_id: user.id,
    accion: 'EDITAR_ESTUDIANTE',
    tabla: 'estudiantes',
    registro_id: id,
    detalles: {
      codigo_personal: camposActualizados.codigo_personal,
      grado: camposActualizados.grado,
    },
  })

  revalidatePath('/dashboard/estudiantes')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function darDeBajaEstudiante(id: string) {
  const validacionId = z.string().uuid('ID inválido.').safeParse(id)
  if (!validacionId.success) {
    return { error: 'Identificador de estudiante inválido.' }
  }

  const { supabase, user, perfil } = await obtenerUsuarioYPerfil()
  if (!user) {
    return { error: 'Sesión expirada. Inicia sesión nuevamente.' }
  }

  if (!perfil || perfil.rol !== 'director') {
    return { error: 'Solo el director puede dar de baja a un estudiante.' }
  }

  const { error } = await supabase
    .from('estudiantes')
    .update({ activo: false })
    .eq('id', validacionId.data)

  if (error) {
    return { error: 'No se pudo dar de baja al estudiante.' }
  }

  await supabase.from('auditoria_logs').insert({
    usuario_id: user.id,
    accion: 'BAJA_ESTUDIANTE',
    tabla: 'estudiantes',
    registro_id: validacionId.data,
    detalles: { activo: false },
  })

  revalidatePath('/dashboard/estudiantes')
  revalidatePath('/dashboard')

  return { ok: true }
}

export async function eliminarEstudiante(id: string) {
  const validacionId = z.string().uuid('ID inválido.').safeParse(id)
  if (!validacionId.success) {
    return { error: 'Identificador de estudiante inválido.' }
  }

  const { supabase, user, perfil } = await obtenerUsuarioYPerfil()
  if (!user) {
    return { error: 'Sesión expirada. Inicia sesión nuevamente.' }
  }

  if (!perfil || perfil.rol !== 'director') {
    return { error: 'Solo el director puede eliminar estudiantes.' }
  }

  const { error } = await supabase
    .from('estudiantes')
    .delete()
    .eq('id', validacionId.data)

  if (error) {
    if (error.code === '23503') {
      return {
        error:
          'Este estudiante tiene registros asociados (asistencias, tareas o pagos). Usa "Dar de baja" para conservar su historial.',
      }
    }
    return { error: 'No se pudo eliminar el estudiante.' }
  }

  await supabase.from('auditoria_logs').insert({
    usuario_id: user.id,
    accion: 'ELIMINAR_ESTUDIANTE',
    tabla: 'estudiantes',
    registro_id: validacionId.data,
    detalles: { eliminado: true },
  })

  revalidatePath('/dashboard/estudiantes')
  revalidatePath('/dashboard')

  return { ok: true }
}