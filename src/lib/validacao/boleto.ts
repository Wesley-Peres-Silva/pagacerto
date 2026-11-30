/**
 * Leitura e validação de boletos (linha digitável ou código de barras), padrão FEBRABAN.
 *
 * - Boleto bancário (cobrança): linha de 47 dígitos / código de barras de 44.
 * - Arrecadação (concessionárias, tributos): linha de 48 dígitos começando com 8.
 *
 * Fator de vencimento: conta os dias a partir de 07/10/1997. Ao chegar em 9999 (21/02/2025) ele
 * reinicia em 1000 (22/02/2025). Como o mesmo fator vale para dois ciclos, escolhemos a data do
 * ciclo mais próximo da data de referência.
 */
import { nomeBanco } from './bancos'
import { modulo10, modulo11Arrecadacao, modulo11Bancario } from './modulos'

export type TipoBoleto = 'bancario' | 'arrecadacao'

export interface ResultadoBoleto {
  valido: boolean
  tipo: TipoBoleto | null
  erros: string[]
  codigoBarras?: string
  linhaDigitavel?: string
  banco?: { codigo: string; nome: string }
  valor?: number | null
  /** ISO yyyy-mm-dd; null quando o boleto não tem vencimento (fator 0000). */
  vencimento?: string | null
}

const DIA_MS = 86_400_000
const BASE_CICLO_1 = Date.UTC(1997, 9, 7) // fator 0
const BASE_CICLO_2 = Date.UTC(2025, 1, 22) // fator 1000 do novo ciclo

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export function dataDoFator(fator: number, referencia = new Date()): string | null {
  if (fator === 0) return null
  const ref = Date.UTC(referencia.getUTCFullYear(), referencia.getUTCMonth(), referencia.getUTCDate())
  const candidatos = [BASE_CICLO_1 + fator * DIA_MS]
  if (fator >= 1000) candidatos.push(BASE_CICLO_2 + (fator - 1000) * DIA_MS)
  candidatos.sort((a, b) => Math.abs(a - ref) - Math.abs(b - ref))
  return iso(candidatos[0])
}

export function fatorDaData(vencimentoIso: string): number {
  const [a, m, d] = vencimentoIso.split('-').map(Number)
  const ms = Date.UTC(a, m - 1, d)
  const fator = ms >= BASE_CICLO_2 ? 1000 + Math.round((ms - BASE_CICLO_2) / DIA_MS) : Math.round((ms - BASE_CICLO_1) / DIA_MS)
  if (fator < 1000 || fator > 9999) throw new Error('Vencimento fora do intervalo do fator')
  return fator
}

const soDigitos = (s: string) => s.replace(/\D/g, '')

// ─── Boleto bancário ─────────────────────────────────────────────────────────

function linhaParaBarrasBancario(l: string): string {
  return l.slice(0, 4) + l[32] + l.slice(33, 47) + l.slice(4, 9) + l.slice(10, 20) + l.slice(21, 31)
}

function barrasParaLinhaBancario(cb: string): string {
  const c1 = cb.slice(0, 4) + cb.slice(19, 24)
  const c2 = cb.slice(24, 34)
  const c3 = cb.slice(34, 44)
  return `${c1}${modulo10(c1)}${c2}${modulo10(c2)}${c3}${modulo10(c3)}${cb[4]}${cb.slice(5, 19)}`
}

function lerBancario(cb: string, linha: string | null, erros: string[], ref: Date): ResultadoBoleto {
  if (linha) {
    const campos: Array<[string, string, number]> = [
      [linha.slice(0, 9), linha[9], 1],
      [linha.slice(10, 20), linha[20], 2],
      [linha.slice(21, 31), linha[31], 3],
    ]
    for (const [num, dv, n] of campos) {
      if (String(modulo10(num)) !== dv) erros.push(`Dígito verificador do campo ${n} da linha digitável não confere.`)
    }
  }
  const dvGeral = modulo11Bancario(cb.slice(0, 4) + cb.slice(5))
  if (String(dvGeral) !== cb[4]) erros.push('Dígito verificador geral do código de barras não confere.')

  const codigoBanco = cb.slice(0, 3)
  const valorCentavos = Number(cb.slice(9, 19))
  return {
    valido: erros.length === 0,
    tipo: 'bancario',
    erros,
    codigoBarras: cb,
    linhaDigitavel: linha ?? barrasParaLinhaBancario(cb),
    banco: { codigo: codigoBanco, nome: nomeBanco(codigoBanco) },
    valor: valorCentavos > 0 ? valorCentavos / 100 : null,
    vencimento: dataDoFator(Number(cb.slice(5, 9)), ref),
  }
}

// ─── Arrecadação ─────────────────────────────────────────────────────────────

function lerArrecadacao(cb: string, linha: string | null, erros: string[]): ResultadoBoleto {
  const idValor = cb[2]
  const mod = idValor === '6' || idValor === '7' ? modulo10 : idValor === '8' || idValor === '9' ? modulo11Arrecadacao : null
  if (!mod) {
    erros.push('Identificador de valor inválido (3º dígito deve ser 6, 7, 8 ou 9).')
    return { valido: false, tipo: 'arrecadacao', erros }
  }
  if (linha) {
    for (let i = 0; i < 4; i++) {
      const bloco = linha.slice(i * 12, i * 12 + 11)
      if (String(mod(bloco)) !== linha[i * 12 + 11]) erros.push(`Dígito verificador do bloco ${i + 1} não confere.`)
    }
  }
  if (String(mod(cb.slice(0, 3) + cb.slice(4))) !== cb[3]) erros.push('Dígito verificador geral não confere.')
  const valorReal = idValor === '6' || idValor === '8'
  return {
    valido: erros.length === 0,
    tipo: 'arrecadacao',
    erros,
    codigoBarras: cb,
    linhaDigitavel: linha ?? undefined,
    valor: valorReal ? Number(cb.slice(4, 15)) / 100 : null,
    vencimento: null,
  }
}

// ─── Entrada pública ─────────────────────────────────────────────────────────

export function analisarBoleto(entrada: string, referencia = new Date()): ResultadoBoleto {
  const d = soDigitos(entrada)
  const erros: string[] = []

  if (d.length === 47) return lerBancario(linhaParaBarrasBancario(d), d, erros, referencia)
  if (d.length === 48 && d[0] === '8') {
    const cb = [0, 1, 2, 3].map((i) => d.slice(i * 12, i * 12 + 11)).join('')
    return lerArrecadacao(cb, d, erros)
  }
  if (d.length === 44) {
    return d[0] === '8' ? lerArrecadacao(d, null, erros) : lerBancario(d, null, erros, referencia)
  }
  return {
    valido: false,
    tipo: null,
    erros: [`Esperado linha digitável (47 ou 48 dígitos) ou código de barras (44 dígitos); recebido ${d.length} dígitos.`],
  }
}

/** Formata a linha digitável bancária no padrão impresso: AAAAA.AAAAA BBBBB.BBBBBB CCCCC.CCCCCC D EEEEEEEEEEEEEE */
export function formatarLinhaDigitavel(linha: string): string {
  const d = soDigitos(linha)
  if (d.length !== 47) return linha
  return `${d.slice(0, 5)}.${d.slice(5, 10)} ${d.slice(10, 15)}.${d.slice(15, 21)} ${d.slice(21, 26)}.${d.slice(26, 32)} ${d[32]} ${d.slice(33)}`
}

/** Gera uma linha digitável bancária válida — usada só para os dados FICTÍCIOS da demonstração e nos testes. */
export function gerarLinhaDigitavel(p: { banco: string; valor: number; vencimento: string; campoLivre: string }): string {
  const campoLivre = soDigitos(p.campoLivre).padStart(25, '0').slice(-25)
  const valor = String(Math.round(p.valor * 100)).padStart(10, '0')
  const fator = String(fatorDaData(p.vencimento)).padStart(4, '0')
  const semDv = `${p.banco}9${fator}${valor}${campoLivre}`
  const dv = modulo11Bancario(semDv)
  const cb = semDv.slice(0, 4) + dv + semDv.slice(4)
  return formatarLinhaDigitavel(barrasParaLinhaBancario(cb))
}
