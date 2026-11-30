import { describe, expect, it } from 'vitest'
import { analisarBoleto, dataDoFator, fatorDaData, gerarLinhaDigitavel } from './boleto'
import { modulo10, modulo11Arrecadacao, modulo11Bancario } from './modulos'

const ref = new Date('2026-11-30T12:00:00Z')

describe('módulos FEBRABAN', () => {
  it('módulo 10', () => {
    expect(modulo10('001905009')).toBe(5)
    expect(modulo10('0')).toBe(0)
  })
  it('módulo 11 bancário troca 0/10/11 por 1', () => {
    expect(modulo11Bancario('0019373700000001000500940144816060680935031')).toBe(3)
  })
  it('módulo 11 de arrecadação troca 10/11 por 0', () => {
    expect(modulo11Arrecadacao('0')).toBe(0)
  })
})

describe('fator de vencimento', () => {
  it('usa o novo ciclo iniciado em 22/02/2025', () => {
    expect(dataDoFator(1000, ref)).toBe('2025-02-22')
    expect(fatorDaData('2026-12-05')).toBe(1000 + 651)
    expect(dataDoFator(1651, ref)).toBe('2026-12-05')
  })
  it('fator 0 = sem vencimento', () => {
    expect(dataDoFator(0, ref)).toBeNull()
  })
})

describe('boleto bancário', () => {
  const linha = gerarLinhaDigitavel({ banco: '341', valor: 3150.8, vencimento: '2026-12-05', campoLivre: '9876543210123456789012345' })

  it('lê banco, valor e vencimento de uma linha válida', () => {
    const r = analisarBoleto(linha, ref)
    expect(r.valido).toBe(true)
    expect(r.tipo).toBe('bancario')
    expect(r.banco).toEqual({ codigo: '341', nome: 'Itaú Unibanco' })
    expect(r.valor).toBe(3150.8)
    expect(r.vencimento).toBe('2026-12-05')
    expect(r.codigoBarras).toHaveLength(44)
  })

  it('aceita o código de barras de 44 dígitos e reconstrói a linha', () => {
    const r1 = analisarBoleto(linha, ref)
    const r2 = analisarBoleto(r1.codigoBarras!, ref)
    expect(r2.valido).toBe(true)
    expect(r2.linhaDigitavel).toBe(linha.replace(/\D/g, ''))
  })

  it('detecta um dígito trocado em qualquer campo', () => {
    const d = linha.replace(/\D/g, '')
    for (const pos of [2, 12, 25, 33, 40]) {
      const trocada = d.slice(0, pos) + ((Number(d[pos]) + 1) % 10) + d.slice(pos + 1)
      expect(analisarBoleto(trocada, ref).valido, `posição ${pos}`).toBe(false)
    }
  })

  it('rejeita tamanho inválido com mensagem clara', () => {
    const r = analisarBoleto('123', ref)
    expect(r.valido).toBe(false)
    expect(r.erros[0]).toMatch(/recebido 3 dígitos/)
  })
})
