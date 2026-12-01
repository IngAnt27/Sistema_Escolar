'use client'

import { Download } from 'lucide-react'
import { descargarCsv } from '@/lib/utils/exportarCsv'

interface BotonExportarCsvProps {
  nombreArchivo: string
  encabezados: string[]
  filas: (string | number | null | undefined)[][]
  etiqueta?: string
}

export function BotonExportarCsv({
  nombreArchivo,
  encabezados,
  filas,
  etiqueta = 'Exportar Excel',
}: BotonExportarCsvProps) {
  function manejarDescarga() {
    if (filas.length === 0) return
    descargarCsv(nombreArchivo, encabezados, filas)
  }

  return (
    <button
      type="button"
      onClick={manejarDescarga}
      disabled={filas.length === 0}
      className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 shadow-xs transition hover:border-emerald-300 hover:bg-emerald-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
    >
      <Download className="h-4 w-4 text-emerald-600" />
      <span>{etiqueta}</span>
    </button>
  )
}