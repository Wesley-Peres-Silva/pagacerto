/** Cálculos do painel a partir das análises — funções puras, fáceis de testar. */
import type { Analise, NivelRisco } from '../api/tipos'

export interface PontoDia {
  dia: string // yyyy-mm-dd
  baixo: number
  medio: number
  alto: number
  valor: number
}

const isoDia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export function serieDiaria(analises: Analise[], dias = 30, hoje = new Date()): PontoDia[] {
  const mapa = new Map<string, PontoDia>()
  for (let i = dias - 1; i >= 0; i--) {
    const d = isoDia(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - i))
    mapa.set(d, { dia: d, baixo: 0, medio: 0, alto: 0, valor: 0 })
  }
  for (const a of analises) {
    const p = mapa.get(isoDia(new Date(a.criadaEm)))
    if (!p) continue
    p[a.resultado.nivel]++
    p.valor += a.resultado.dados.valor ?? 0
  }
  return [...mapa.values()]
}

export function noPeriodo(analises: Analise[], dias: number, deslocamento = 0, hoje = new Date()): Analise[] {
  const fim = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() + 1 - deslocamento).getTime()
  const ini = fim - dias * 86_400_000
  return analises.filter((a) => {
    const t = new Date(a.criadaEm).getTime()
    return t >= ini && t < fim
  })
}

export const somaValor = (lista: Analise[]) => lista.reduce((a, x) => a + (x.resultado.dados.valor ?? 0), 0)
export const contar = (lista: Analise[], nivel: NivelRisco) => lista.filter((a) => a.resultado.nivel === nivel).length

/** Variação percentual entre dois períodos (null quando não há base de comparação). */
export function variacao(atual: number, anterior: number): number | null {
  if (!anterior) return null
  return ((atual - anterior) / anterior) * 100
}
