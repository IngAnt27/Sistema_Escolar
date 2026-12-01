'use client'

import { createPortal } from 'react-dom'
import { useEffect, useState } from 'react'
import { Printer, Receipt, X } from 'lucide-react'

const INSTITUCION = {
  nombre: 'COLEGIO / INSTITUTO KORA',
  subtitulo: 'Comprobante Oficial de Pago',
  logoInstitucion: '/logo-institucion.png',
}

export interface DatosRecibo {
  id: string
  numero_recibo: string
  fecha_pago: string
  concepto: string
  mes_correspondiente: string | null
  metodo_pago: string
  monto: number
  estudianteNombre: string
  estudianteGrado: string
}

function formatoQuetzales(valor: number) {
  return new Intl.NumberFormat('es-GT', {
    style: 'currency',
    currency: 'GTQ',
  }).format(valor)
}

export function ReciboPagoModal({ pago }: { pago: DatosRecibo }) {
  const [abierto, setAbierto] = useState(false)

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setAbierto(false)
    }
    if (abierto) {
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }
  }, [abierto])

  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-blue-600 hover:bg-blue-50 hover:text-blue-700"
        title="Ver e imprimir recibo"
      >
        <Printer className="h-3.5 w-3.5"/>
        <span>Recibo</span>
      </button>

      {abierto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 print:static print:block print:bg-white print:p-0"
            onClick={() => setAbierto(false)}
          >
            <div
              className="w-full max-w-xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl print:max-w-none print:rounded-none print:border-none print:shadow-none"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Barra superior del modal (oculta al imprimir) */}
              <div className="flex items-center justify-between bg-[#0f172a] px-5 py-3.5 text-white print:hidden">
                <div className="flex items-center gap-2.5">
                  <Receipt className="h-4 w-4 text-emerald-400"/>
                  <span className="text-sm font-bold">
                    Recibo {pago.numero_recibo}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-600"
                  >
                    <Printer className="h-3.5 w-3.5"/>
                    <span>Imprimir</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAbierto(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    aria-label="Cerrar recibo"
                  >
                    <X className="h-4 w-4"/>
                  </button>
                </div>
              </div>

              {/* Cuerpo imprimible del recibo (formato media carta) */}
              <div className="p-6 print:p-4">
                <div className="rounded-2xl border-2 border-slate-800 p-5">
                  {/* Encabezado */}
                  <div className="flex items-center justify-between gap-4 border-b border-slate-300 pb-4">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={INSTITUCION.logoInstitucion}
                        alt="Logo institución"
                        className="h-12 w-12 object-contain"
                      />
                      <div>
                        <h2 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                          {INSTITUCION.nombre}
                        </h2>
                        <p className="text-[11px] font-semibold uppercase text-slate-500">
                          {INSTITUCION.subtitulo}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        No. de Recibo
                      </p>
                      <p className="tabular-nums font-mono text-base font-black text-rose-700">
                        {pago.numero_recibo}
                      </p>
                      <p className="tabular-nums text-[11px] text-slate-600">
                        Fecha: {pago.fecha_pago}
                      </p>
                    </div>
                  </div>

                  {/* Datos del estudiante */}
                  <div className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
                    <div>
                      <span className="font-bold uppercase text-slate-500">
                        Estudiante:{' '}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {pago.estudianteNombre}
                      </span>
                    </div>
                    <div className="sm:text-right">
                      <span className="font-bold uppercase text-slate-500">
                        Grado:{' '}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {pago.estudianteGrado}
                      </span>
                    </div>
                  </div>

                  {/* Detalle del pago */}
                  <div className="mt-4 overflow-hidden rounded-xl border border-slate-300">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-300 bg-slate-100 font-bold uppercase text-slate-700">
                        <tr>
                          <th className="px-3 py-2">Concepto</th>
                          <th className="px-3 py-2">Método</th>
                          <th className="px-3 py-2 text-right">Monto</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="px-3 py-3 font-semibold capitalize text-slate-900">
                            {pago.concepto}
                            {pago.mes_correspondiente
                              ? ` — ${pago.mes_correspondiente}`
                              : ''}
                          </td>
                          <td className="px-3 py-3 capitalize text-slate-700">
                            {pago.metodo_pago}
                          </td>
                          <td className="tabular-nums px-3 py-3 text-right text-sm font-extrabold text-slate-900">
                            {formatoQuetzales(Number(pago.monto))}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Total destacado */}
                  <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-200">
                    <span className="text-xs font-bold uppercase text-slate-600">
                      Total Cancelado
                    </span>
                    <span className="tabular-nums text-lg font-black text-emerald-700 print:text-slate-900">
                      {formatoQuetzales(Number(pago.monto))}
                    </span>
                  </div>

                  {/* Firmas */}
                  <div className="mt-10 grid grid-cols-2 gap-8 text-center">
                    <div>
                      <div className="mx-auto w-40 border-t border-slate-800 pt-1">
                        <p className="text-[11px] font-bold text-slate-900">
                          Caja / Administración
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Firma y sello
                        </p>
                      </div>
                    </div>
                    <div>
                      <div className="mx-auto w-40 border-t border-slate-800 pt-1">
                        <p className="text-[11px] font-bold text-slate-900">
                          Padre / Encargado
                        </p>
                        <p className="text-[10px] text-slate-500">
                          De conformidad
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}