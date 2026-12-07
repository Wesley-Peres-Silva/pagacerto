// Gera a planilha .xlsx do resultado no próprio navegador (exceljs carregado só no clique).
// Aba "Resumo" com positivas, negativas e saldo; aba "Lançamentos" com cada linha colada.
// As horas vão como texto HH:MM (o Excel não mostra hora negativa no formato de hora) e
// também em horas decimais, como número, para quem quiser fazer contas na planilha.
import { formatarHoras, type ResultadoSoma } from './somar'

const VERDE = 'FF04382B'
const CLARO = 'FFF1FAF5'
const BORDA = { style: 'thin' as const, color: { argb: 'FFD6DEE3' } }
const BORDAS = { top: BORDA, left: BORDA, bottom: BORDA, right: BORDA }
const NUM_DEC = '#,##0.00;[Red]-#,##0.00'

export async function gerarPlanilhaHoras(r: ResultadoSoma): Promise<Blob> {
  const { default: ExcelJS } = await import('exceljs')
  const wb = new ExcelJS.Workbook()
  wb.created = new Date()

  // ── Resumo ──
  const resumo = wb.addWorksheet('Resumo', { views: [{ showGridLines: false }] })
  resumo.columns = [{ width: 28 }, { width: 16 }, { width: 18 }, { width: 14 }]
  resumo.mergeCells('A1:D1')
  const titulo = resumo.getCell('A1')
  titulo.value = 'Soma de horas'
  titulo.font = { bold: true, size: 16, color: { argb: 'FFFFFFFF' } }
  titulo.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } }
  titulo.alignment = { vertical: 'middle', indent: 1 }
  resumo.getRow(1).height = 30
  resumo.getCell('A2').value = `Gerado em ${new Date().toLocaleString('pt-BR')}`
  resumo.getCell('A2').font = { italic: true, size: 9, color: { argb: 'FF5B6B78' } }

  const cab = resumo.getRow(4)
  cab.values = ['', 'Horas (HH:MM)', 'Horas decimais', 'Lançamentos']
  const linhasResumo: Array<[string, number, number, string]> = [
    ['Total positivo', r.positivoSegundos, r.qtdPositivas, 'FF0B7A4D'],
    ['Total negativo', r.negativoSegundos, r.qtdNegativas, 'FFDC2626'],
    ['Saldo (positivo − negativo)', r.totalSegundos, r.validas, r.totalSegundos < 0 ? 'FFDC2626' : 'FF14212B'],
  ]
  linhasResumo.forEach(([rotulo, seg, qtd, cor], i) => {
    const row = resumo.getRow(5 + i)
    row.values = [rotulo, formatarHoras(seg), seg / 3600, qtd]
    row.getCell(2).font = { bold: true, color: { argb: cor } }
    row.getCell(2).alignment = { horizontal: 'right' }
    row.getCell(3).numFmt = NUM_DEC
    if (i === 2) {
      row.eachCell((c) => { c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CLARO } } })
      row.getCell(1).font = { bold: true }
    }
  })
  if (r.ignoradas > 0) {
    resumo.getCell('A9').value = `${r.ignoradas} linha(s) não reconhecida(s) como hora — ver aba Lançamentos.`
    resumo.getCell('A9').font = { size: 9, color: { argb: 'FFB45309' } }
  }
  estilizarTabela(resumo, 4, 7, 4)

  // ── Lançamentos ──
  const lanc = wb.addWorksheet('Lançamentos', { views: [{ state: 'frozen', ySplit: 1 }] })
  lanc.columns = [
    { header: 'Linha', width: 8 },
    { header: 'Valor colado', width: 22 },
    { header: 'Horas (HH:MM)', width: 16 },
    { header: 'Horas decimais', width: 16 },
    { header: 'Tipo', width: 12 },
  ]
  for (const l of r.linhas) {
    const tipo = l.segundos === null ? 'Ignorada' : l.segundos < 0 ? 'Negativa' : 'Positiva'
    const row = lanc.addRow([l.linha, l.original, l.segundos === null ? '' : formatarHoras(l.segundos), l.segundos === null ? null : l.segundos / 3600, tipo])
    row.getCell(3).alignment = { horizontal: 'right' }
    row.getCell(4).numFmt = NUM_DEC
    const cor = tipo === 'Negativa' ? 'FFDC2626' : tipo === 'Ignorada' ? 'FFB45309' : 'FF0B7A4D'
    row.getCell(5).font = { color: { argb: cor } }
  }
  estilizarTabela(lanc, 1, lanc.rowCount, 5)
  lanc.autoFilter = { from: 'A1', to: `E${Math.max(1, lanc.rowCount)}` }

  const buf = await wb.xlsx.writeBuffer()
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

function estilizarTabela(ws: import('exceljs').Worksheet, linhaCab: number, ultima: number, colunas: number) {
  const cab = ws.getRow(linhaCab)
  for (let c = 1; c <= colunas; c++) {
    const cell = cab.getCell(c)
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: VERDE } }
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
  }
  for (let r = linhaCab; r <= ultima; r++) {
    for (let c = 1; c <= colunas; c++) ws.getRow(r).getCell(c).border = BORDAS
  }
}
