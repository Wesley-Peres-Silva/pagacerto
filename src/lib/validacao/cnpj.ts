/**
 * Validação de CNPJ, incluindo o formato ALFANUMÉRICO (IN RFB nº 2.229/2024), emitido a partir de
 * julho de 2026: as 12 primeiras posições aceitam letras e números; os 2 dígitos verificadores
 * continuam numéricos. Cada caractere vale (código ASCII − 48), então "0"–"9" continuam valendo
 * 0–9 e "A" vale 17 — o cálculo dos CNPJs numéricos antigos não muda.
 */

const PESOS_DV1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
const PESOS_DV2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]

const valor = (c: string) => c.charCodeAt(0) - 48

function digito(base: string, pesos: number[]): number {
  const soma = [...base].reduce((acc, c, i) => acc + valor(c) * pesos[i], 0)
  const resto = soma % 11
  return resto < 2 ? 0 : 11 - resto
}

/** Remove máscara e normaliza para maiúsculas. */
export function limparCnpj(raw: string): string {
  return raw.toUpperCase().replace(/[^0-9A-Z]/g, '')
}

export function validarCnpj(raw: string): boolean {
  const s = limparCnpj(raw)
  if (!/^[0-9A-Z]{12}\d{2}$/.test(s)) return false
  if (/^(.)\1{13}$/.test(s)) return false
  const dv1 = digito(s.slice(0, 12), PESOS_DV1)
  const dv2 = digito(s.slice(0, 12) + dv1, PESOS_DV2)
  return s.endsWith(`${dv1}${dv2}`)
}

/** Completa uma base de 12 caracteres com os dígitos verificadores (usado nos dados de demonstração). */
export function completarCnpj(base12: string): string {
  const b = limparCnpj(base12)
  if (!/^[0-9A-Z]{12}$/.test(b)) throw new Error('Base do CNPJ deve ter 12 caracteres')
  const dv1 = digito(b, PESOS_DV1)
  const dv2 = digito(b + dv1, PESOS_DV2)
  return `${b}${dv1}${dv2}`
}

export function formatarCnpj(raw: string): string {
  const s = limparCnpj(raw)
  if (s.length !== 14) return raw
  return `${s.slice(0, 2)}.${s.slice(2, 5)}.${s.slice(5, 8)}/${s.slice(8, 12)}-${s.slice(12)}`
}

export function mesmoCnpj(a: string, b: string): boolean {
  return limparCnpj(a) === limparCnpj(b)
}
