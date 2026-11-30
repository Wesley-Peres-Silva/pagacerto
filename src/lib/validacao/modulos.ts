/**
 * Dígitos verificadores usados nos boletos (padrão FEBRABAN).
 * Funções puras, sem dependências — a mesma lógica vai para o backend depois.
 */

/** Módulo 10: pesos 2,1,2,1… da direita para a esquerda, somando os dígitos dos produtos. */
export function modulo10(numero: string): number {
  let soma = 0
  let peso = 2
  for (let i = numero.length - 1; i >= 0; i--) {
    let produto = Number(numero[i]) * peso
    if (produto > 9) produto = Math.floor(produto / 10) + (produto % 10)
    soma += produto
    peso = peso === 2 ? 1 : 2
  }
  return (10 - (soma % 10)) % 10
}

function somaModulo11(numero: string): number {
  let soma = 0
  let peso = 2
  for (let i = numero.length - 1; i >= 0; i--) {
    soma += Number(numero[i]) * peso
    peso = peso === 9 ? 2 : peso + 1
  }
  return soma
}

/** Módulo 11 do DV geral do boleto bancário: resultados 0, 10 e 11 viram 1. */
export function modulo11Bancario(numero: string): number {
  const dv = 11 - (somaModulo11(numero) % 11)
  return dv === 0 || dv === 10 || dv === 11 ? 1 : dv
}

/** Módulo 11 das contas de arrecadação (concessionárias e tributos): 10 e 11 viram 0. */
export function modulo11Arrecadacao(numero: string): number {
  const dv = 11 - (somaModulo11(numero) % 11)
  return dv > 9 ? 0 : dv
}
