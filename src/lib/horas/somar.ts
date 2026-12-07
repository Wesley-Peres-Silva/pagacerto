// Soma de horas colada do Excel (uma célula por linha). Tudo roda no navegador.
//
// Formatos aceitos por linha:
//   08:30   8:30:15   37:45 (formato [h]:mm)   -01:15 (saldo negativo)
//   8h30   8h   45min   1h 30min
//   8,5  /  8.5          → horas decimais (8h30)
//   01/01/1900 08:30     → o Excel às vezes cola a data junto; usa só a hora
// Linhas vazias são puladas; texto que não é hora (ex.: o cabeçalho) entra em "ignoradas".

export interface LinhaHora {
  linha: number
  original: string
  /** Segundos interpretados; null quando a linha foi ignorada. */
  segundos: number | null
  /** Como a linha foi lida, para conferência. */
  leitura: string
}

export interface ResultadoSoma {
  linhas: LinhaHora[]
  totalSegundos: number
  /** Soma só das linhas positivas (segundos, >= 0). */
  positivoSegundos: number
  /** Soma só das linhas negativas (segundos, <= 0). */
  negativoSegundos: number
  qtdPositivas: number
  qtdNegativas: number
  validas: number
  ignoradas: number
}

const HHMM = /^(-)?(\d{1,6}):([0-5]?\d)(?::([0-5]?\d))?$/
const HMIN = /^(-)?(?:(\d{1,6})\s*h)?\s*(?:(\d{1,4})\s*(?:min|m))?\s*(?:(\d{1,4})\s*s)?$/i
const DECIMAL = /^(-)?(\d{1,6})(?:[.,](\d+))?$/

function lerUma(bruto: string): { segundos: number; leitura: string } | null {
  let t = bruto.trim().replace(/\s+/g, ' ')
  if (!t) return null
  // Sinal negativo como o Excel/RH costuma colar: "- 00:30" (com espaço), "−00:30" (sinal
  // tipográfico), "–00:30" (traço), "(00:30)" (contábil) ou "00:30-" (sinal no fim).
  t = t.replace(/^[\u2212\u2013\u2014]/, '-')
  const contabil = t.match(/^\((.+)\)$/)
  if (contabil) t = `-${contabil[1].trim()}`
  const sinalNoFim = t.match(/^([^-].*?)\s*[-\u2212\u2013]$/)
  if (sinalNoFim) t = `-${sinalNoFim[1]}`
  t = t.replace(/^-\s+/, '-')
  // "01/01/1900 08:30:00" ou "1900-01-01 08:30" → só a parte da hora
  const comData = t.match(/^\d{1,4}[/-]\d{1,2}[/-]\d{1,4}\s+(.+)$/)
  if (comData) t = comData[1]

  let m = t.match(HHMM)
  if (m) {
    const s = Number(m[2]) * 3600 + Number(m[3]) * 60 + Number(m[4] ?? 0)
    return { segundos: m[1] ? -s : s, leitura: 'horas:minutos' }
  }
  // "8h30" (minutos sem unidade logo depois do h)
  m = t.match(/^(-)?(\d{1,6})\s*h\s*(\d{1,2})$/i)
  if (m) {
    const s = Number(m[2]) * 3600 + Number(m[3]) * 60
    return { segundos: m[1] ? -s : s, leitura: 'h / min' }
  }
  m = t.match(HMIN)
  if (m && (m[2] || m[3] || m[4])) {
    const s = Number(m[2] ?? 0) * 3600 + Number(m[3] ?? 0) * 60 + Number(m[4] ?? 0)
    return { segundos: m[1] ? -s : s, leitura: 'h / min' }
  }
  m = t.match(DECIMAL)
  if (m) {
    const horas = Number(`${m[2]}.${m[3] ?? '0'}`)
    const s = Math.round(horas * 3600)
    return { segundos: m[1] ? -s : s, leitura: 'horas decimais' }
  }
  return null
}

export function somarHoras(texto: string): ResultadoSoma {
  const linhas: LinhaHora[] = []
  // Excel separa células por \t (várias colunas) e linhas por \n; cada célula conta
  texto.split(/\r?\n/).forEach((l, i) => {
    for (const celula of l.split('\t')) {
      if (!celula.trim()) continue
      const r = lerUma(celula)
      linhas.push({ linha: i + 1, original: celula.trim(), segundos: r?.segundos ?? null, leitura: r?.leitura ?? 'ignorada' })
    }
  })
  const validas = linhas.filter((l) => l.segundos !== null)
  const pos = validas.filter((l) => (l.segundos ?? 0) >= 0)
  const neg = validas.filter((l) => (l.segundos ?? 0) < 0)
  return {
    linhas,
    totalSegundos: validas.reduce((acc, l) => acc + (l.segundos ?? 0), 0),
    positivoSegundos: pos.reduce((acc, l) => acc + (l.segundos ?? 0), 0),
    negativoSegundos: neg.reduce((acc, l) => acc + (l.segundos ?? 0), 0),
    qtdPositivas: pos.length,
    qtdNegativas: neg.length,
    validas: validas.length,
    ignoradas: linhas.length - validas.length,
  }
}

/** 135000 → "37:30" (ou "37:30:15" se houver segundos). */
export function formatarHoras(segundos: number, comSegundos = segundos % 60 !== 0): string {
  const neg = segundos < 0
  const abs = Math.abs(segundos)
  const h = Math.floor(abs / 3600)
  const m = Math.floor((abs % 3600) / 60)
  const s = abs % 60
  const base = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}${comSegundos ? `:${String(s).padStart(2, '0')}` : ''}`
  return neg ? `-${base}` : base
}

/** 135000 → "37,50" (horas decimais, vírgula). */
export function formatarDecimal(segundos: number): string {
  return (segundos / 3600).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
