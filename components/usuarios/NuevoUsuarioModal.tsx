'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  UserPlus,
  X,
  User,
  Mail,
  Lock,
  Shield,
  BookOpen,
  Camera,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Layers,
  Plus,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { crearUsuario } from '@/app/actions/usuarios'

interface NuevoUsuarioModalProps {
  gradosDisponibles?: string[]
}

function claveGrado(grado: string): string {
  return grado
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function deduplicarGrados(grados: string[]): string[] {
  const vistos = new Set<string>()
  const resultado: string[] = []
  for (const raw of grados) {
    const limpio = raw.trim()
    if (!limpio) continue
    const clave = claveGrado(limpio)
    if (!vistos.has(clave)) {
      vistos.add(clave)
      resultado.push(limpio)
    }
  }
  return resultado
}

export function NuevoUsuarioModal({
  gradosDisponibles = [],
}: NuevoUsuarioModalProps) {
  const router = useRouter()
  const inputFotoRef = useRef<HTMLInputElement>(null)

  const [abierto, setAbierto] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [mensaje, setMensaje] = useState<{
    tipo: 'ok' | 'error'
    texto: string
  } | null>(null)

  const [nombreCompleto, setNombreCompleto] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [curso, setCurso] = useState('')
  const [rol, setRol] = useState<'docente' | 'director'>('docente')
  const [gradosSeleccionados, setGradosSeleccionados] = useState<string[]>([])
  const [nuevoGrado, setNuevoGrado] = useState('')
  const [archivoFoto, setArchivoFoto] = useState<File | null>(null)
  const [previewFoto, setPreviewFoto] = useState<string | null>(null)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !cargando) {
        setAbierto(false)
        setMensaje(null)
      }
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto, cargando])

  useEffect(() => {
    return () => {
      if (previewFoto && previewFoto.startsWith('blob:')) {
        URL.revokeObjectURL(previewFoto)
      }
    }
  }, [previewFoto])

  function alternarGrado(grado: string) {
    const objetivo = claveGrado(grado)
    setGradosSeleccionados((prev) => {
      const existe = prev.some((g) => claveGrado(g) === objetivo)
      return existe
        ? prev.filter((g) => claveGrado(g) !== objetivo)
        : deduplicarGrados([...prev, grado])
    })
  }

  function agregarGradoPersonalizado() {
    const limpio = nuevoGrado.trim()
    if (!limpio) return
    const objetivo = claveGrado(limpio)
    setGradosSeleccionados((prev) =>
      prev.some((g) => claveGrado(g) === objetivo)
        ? prev
        : deduplicarGrados([...prev, limpio])
    )
    setNuevoGrado('')
  }

  function manejarCambioFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setMensaje({ tipo: 'error', texto: 'Selecciona una imagen válida.' })
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setMensaje({ tipo: 'error', texto: 'La foto no debe superar los 2 MB.' })
      return
    }

    if (previewFoto && previewFoto.startsWith('blob:')) {
      URL.revokeObjectURL(previewFoto)
    }

    setMensaje(null)
    setArchivoFoto(file)
    setPreviewFoto(URL.createObjectURL(file))
  }

  async function manejarEnvio(e: React.FormEvent) {
    e.preventDefault()
    if (cargando) return
    setCargando(true)
    setMensaje(null)

    let fotoUrl: string | null = null

    if (archivoFoto) {
      const supabase = createClient()
      const extension = archivoFoto.name.split('.').pop()?.toLowerCase() || 'jpg'
      const rutaArchivo = `perfiles/nuevo-${Date.now()}.${extension}`

      const { error: errorSubida } = await supabase.storage
        .from('fotos-estudiantes')
        .upload(rutaArchivo, archivoFoto, { upsert: true })

      if (errorSubida) {
        setCargando(false)
        setMensaje({
          tipo: 'error',
          texto: 'No se pudo subir la fotografía a Supabase Storage.',
        })
        return
      }

      const { data: urlData } = supabase.storage
        .from('fotos-estudiantes')
        .getPublicUrl(rutaArchivo)

      fotoUrl = urlData.publicUrl
    }

    const res = await crearUsuario({
      nombre_completo: nombreCompleto,
      email,
      password,
      rol,
      curso: curso.trim() || null,
      grados_asignados:
        rol === 'docente' ? deduplicarGrados(gradosSeleccionados) : [],
      foto_url: fotoUrl,
    })

    setCargando(false)

    if (res.error) {
      setMensaje({ tipo: 'error', texto: res.error })
      return
    }

    if (previewFoto && previewFoto.startsWith('blob:')) {
      URL.revokeObjectURL(previewFoto)
    }

    setMensaje({ tipo: 'ok', texto: 'Usuario creado correctamente.' })
    setNombreCompleto('')
    setEmail('')
    setPassword('')
    setCurso('')
    setRol('docente')
    setGradosSeleccionados([])
    setNuevoGrado('')
    setArchivoFoto(null)
    setPreviewFoto(null)
    if (inputFotoRef.current) inputFotoRef.current.value = ''
    router.refresh()
  }

  const opcionesGrados = deduplicarGrados([
    ...gradosDisponibles,
    ...gradosSeleccionados,
  ])

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setMensaje(null)
          setAbierto(true)
        }}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-blue-800 active:scale-[0.98] sm:w-auto"
      >
        <UserPlus className="h-4 w-4" />
        <span>Nuevo usuario</span>
      </button>

      {abierto && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
          onClick={() => !cargando && setAbierto(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Cabecera KORA */}
            <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
                  <UserPlus className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold sm:text-lg">
                    Crear cuenta de acceso
                  </h2>
                  <p className="text-xs text-slate-400">
                    Asigna credenciales, foto, curso y grados para docentes
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setAbierto(false)}
                disabled={cargando}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                aria-label="Cerrar modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Formulario */}
            <form
              onSubmit={manejarEnvio}
              className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6"
            >
              {mensaje && (
                <div
                  className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium ${
                    mensaje.tipo === 'ok'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {mensaje.tipo === 'ok' ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  )}
                  <span>{mensaje.texto}</span>
                </div>
              )}

              <div className="space-y-4 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs">
                {/* Foto */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#0f172a] text-blue-400">
                      {previewFoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewFoto}
                          alt="Vista previa"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Camera className="h-5 w-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Fotografía
                      </p>
                      <p className="text-xs text-slate-500">
                        Opcional · JPG o PNG (máx. 2 MB)
                      </p>
                    </div>
                  </div>

                  <input
                    ref={inputFotoRef}
                    type="file"
                    accept="image/*"
                    onChange={manejarCambioFoto}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => inputFotoRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-slate-100"
                  >
                    <Camera className="h-3.5 w-3.5 text-blue-600" />
                    <span>{previewFoto ? 'Cambiar' : 'Subir foto'}</span>
                  </button>
                </div>

                <div>
                  <label
                    htmlFor="nombre_completo"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >
                    Nombre completo
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="nombre_completo"
                      required
                      value={nombreCompleto}
                      onChange={(e) => setNombreCompleto(e.target.value)}
                      placeholder="Prof. Carlos Méndez"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="docente@colegio.edu.gt"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="curso"
                    className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                  >
                    Curso que imparte
                  </label>
                  <div className="relative">
                    <BookOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="curso"
                      value={curso}
                      onChange={(e) => setCurso(e.target.value)}
                      placeholder="Ej. Música, Matemáticas, Computación"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="password"
                      className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      Contraseña inicial
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="password"
                        type="password"
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Mínimo 6 caracteres"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="rol"
                      className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500"
                    >
                      Rol en el sistema
                    </label>
                    <div className="relative">
                      <Shield className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <select
                        id="rol"
                        value={rol}
                        onChange={(e) =>
                          setRol(e.target.value as 'docente' | 'director')
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2.5 pl-10 pr-3.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-600 focus:bg-white focus:ring-4 focus:ring-blue-600/10"
                      >
                        <option value="docente">Docente</option>
                        <option value="director">Director</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Grados asignados (solo aplica a docentes) */}
                {rol === 'docente' && (
                  <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        <Layers className="h-3.5 w-3.5 text-blue-600" />
                        <span>Grados asignados para gestionar alumnos</span>
                      </label>
                      <span className="tabular-nums text-[11px] font-semibold text-slate-500">
                        {gradosSeleccionados.length} seleccionados
                      </span>
                    </div>

                    {opcionesGrados.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {opcionesGrados.map((grado) => {
                          const activo = gradosSeleccionados.some(
                            (g) => claveGrado(g) === claveGrado(grado)
                          )
                          return (
                            <button
                              key={claveGrado(grado)}
                              type="button"
                              onClick={() => alternarGrado(grado)}
                              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                                activo
                                  ? 'bg-blue-600 text-white shadow-xs'
                                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {grado}
                            </button>
                          )
                        })}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={nuevoGrado}
                        onChange={(e) => setNuevoGrado(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            agregarGradoPersonalizado()
                          }
                        }}
                        placeholder="Agregar otro grado (ej. 5to Administración)"
                        className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10"
                      />
                      <button
                        type="button"
                        onClick={agregarGradoPersonalizado}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0f172a] px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>Agregar</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  disabled={cargando}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={cargando}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-blue-800 disabled:opacity-60"
                >
                  {cargando ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Creando...</span>
                    </>
                  ) : (
                    <span>Crear usuario</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default NuevoUsuarioModal