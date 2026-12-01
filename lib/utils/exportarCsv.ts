import ExcelJS from 'exceljs'

export async function descargarCsv(
  nombreArchivo: string,
  encabezados: string[],
  filas: (string | number | null | undefined)[][]
) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Reporte')

  // 1. Fila de encabezados con estilo institucional
  const headerRow = sheet.addRow(encabezados)
  headerRow.height = 24
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0F172A' },
    }
    cell.alignment = { vertical: 'middle', horizontal: 'center' }
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      bottom: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    }
  })

  // 2. Filas de datos con efecto cebra y bordes suaves
  filas.forEach((fila, idx) => {
    const row = sheet.addRow(fila.map((v) => v ?? ''))
    row.height = 20
    const esPar = idx % 2 === 1

    row.eachCell((cell) => {
      cell.font = { size: 10, color: { argb: 'FF1E293B' } }
      if (esPar) {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: 'FFF8FAFC' },
        }
      }
      cell.alignment = { vertical: 'middle' }
      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      }
    })
  })

  // 3. Autoajustar ancho de columnas
  sheet.columns.forEach((col, i) => {
    const maxLen = Math.max(
      encabezados[i]?.length ?? 10,
      ...filas.map((f) => String(f[i] ?? '').length)
    )
    col.width = Math.min(Math.max(maxLen + 4, 12), 45)
  })

  // 4. Filtros automáticos en la primera fila
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: encabezados.length },
  }

  // 5. Generar y descargar archivo .xlsx real
  const buffer = await workbook.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)

  const nombreFinal = nombreArchivo.replace(/\.csv$/i, '') + '.xlsx'
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.setAttribute('download', nombreFinal)
  document.body.appendChild(enlace)
  enlace.click()
  document.body.removeChild(enlace)
  URL.revokeObjectURL(url)
}