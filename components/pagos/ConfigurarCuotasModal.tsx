'use client'

import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Save,
  Settings2,
  X,
} from 'lucide-react'
import {
  guardarCuotasPorGrado,
  type CuotaGradoInput,
} from '@/app/actions/cuotas'

export interface CuotaGrado {
  grado: string
  cuota_inscripcion: number
  cuota_colegiatura: number
  cuota_examen: number
}

interface ConfigurarCuotasModalProps {
  grados: string[]
  cuotasIniciales: CuotaGrado[]
}

export function ConfigurarCuotasModal({
  grados,
  cuotasIniciales,
}: ConfigurarCuotasModalProps) {
  const router = useRouter()
  const [abierto, setAbierto] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [estado, setEstado] = useState<{
    tipo: 'ok' | 'error'
    texto: string
  } | null>(null)

  const [filas, setFilas] = useState<CuotaGradoInput[]>([])

  function abrirModal() {
    const mapa = new Map(cuotasIniciales.map((c) => [c.grado, c]))
    const lista = grados.map((grado) => {
      const existente = mapa.get(grado)
      return {
        grado,
        cuota_inscripcion: Number(existente?.cuota_inscripcion ?? 0),
        cuota_colegiatura: Number(existente?.cuota_colegiatura ?? 0),
        cuota_examen: Number(existente?.cuota_examen ?? 0),
      }
    })
    setFilas(lista)
    setEstado(null)
    setAbierto(true)
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !guardando) setAbierto(false)
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto, guardando])

  function actualizarCampo(
    grado: string,
    campo: 'cuota_inscripcion' | 'cuota_colegiatura' | 'cuota_examen',
    valor: string
  ) {
    const num = Math.max(0, Number(valor) || 0)
    setFilas((prev) =>
      prev.map((f) => (f.grado === grado ? { ...f, [campo]: num } : f))
    )
  }

  async function manejarGuardar(e: React.FormEvent) {
    e.preventDefault()
    if (filas.length === 0 || guardando) return
    setGuardando(true)
    setEstado(null)

    const res = await guardarCuotasPorGrado(filas)
    setGuardando(false)

    if (res.error) {
      setEstado({ tipo: 'error', texto: res.error })
      return
    }

    setEstado({
      tipo: 'ok',
      texto: 'Tarifas guardadas. Ahora los montos se llenarán automáticamente.',
    })
    router.refresh()
  }

  return (
    <>
      <button
        type="button"
        onClick={abrirModal}
        className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] sm:w-auto"
      >
        <Settings2 className="h-4 w-4 text-slate-600" />
        <span>Cuotas</span>
      </button>

      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-4"
            onClick={() => !guardando && setAbierto(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-[#F1F5F9] shadow-2xl sm:rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera */}
              <div className="flex items-center justify-between gap-3 bg-[#0f172a] px-5 py-4 text-white sm:px-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md shadow-blue-600/30">
                    <Settings2 className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold sm:text-lg">
                      Tarifas Automáticas por Grado
                    </h2>
                    <p className="text-xs text-slate-400">
                      Define los montos en Quetzales para autocompletar al
                      registrar pagos
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  disabled={guardando}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                  aria-label="Cerrar configuración de cuotas"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form
                onSubmit={manejarGuardar}
                className="flex-1 space-y-4 overflow-y-auto p-5 sm:p-6"
              >
                {estado && (
                  <div
                    className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-medium ${
                      estado.tipo === 'ok'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-700'
                    }`}
                  >
                    {estado.tipo === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <span>{estado.texto}</span>
                  </div>
                )}

                <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs">
                  {filas.length === 0 ? (
                    <p className="px-5 py-10 text-center text-xs text-slate-500">
                      Aún no hay grados con estudiantes activos para configurar.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-500">
                          <tr>
                            <th className="px-4 py-3">Grado</th>
                            <th className="px-4 py-3">Inscripción (Q)</th>
                            <th className="px-4 py-3">Colegiatura (Q)</th>
                            <th className="px-4 py-3">Examen (Q)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {filas.map((f) => (
                            <tr key={f.grado}>
                              <td className="px-4 py-3 font-bold text-slate-900">
                                {f.grado}
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={f.cuota_inscripcion}
                                  onChange={(e) =>
                                    actualizarCampo(
                                      f.grado,
                                      'cuota_inscripcion',
                                      e.target.value
                                    )
                                  }
                                  className="tabular-nums w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                                />
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={f.cuota_colegiatura}
                                  onChange={(e) =>
                                    actualizarCampo(
                                      f.grado,
                                      'cuota_colegiatura',
                                      e.target.value
                                    )
                                  }
                                  className="tabular-nums w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                                />
                              </td>
                              <td className="px-4 py-2.5">
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  value={f.cuota_examen}
                                  onChange={(e) =>
                                    actualizarCampo(
                                      f.grado,
                                      'cuota_examen',
                                      e.target.value
                                    )
                                  }
                                  className="tabular-nums w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-bold text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    disabled={guardando}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={guardando || filas.length === 0}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-600/25 transition hover:from-blue-700 hover:to-blue-800 disabled:opacity-60"
                  >
                    {guardando ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <Save className="h-4 w-4" />
                        <span>Guardar tarifas</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}