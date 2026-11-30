import { describe, expect, it } from 'vitest'
import { FORNECEDORES_DEMO, exemplosDemo, historicoDemo } from '../api/dados-demo'
import { analisarPagamento } from './analisar'

const hoje = new Date('2026-11-30T12:00:00')
const historico = historicoDemo(hoje)

describe('motor de risco — cenários da demonstração', () => {
  for (const ex of exemplosDemo(historico, hoje)) {
    it(`${ex.titulo} → risco ${ex.esperado}`, () => {
      const fornecedor = FORNECEDORES_DEMO.find((f) => f.id === ex.entrada.fornecedorId)
      const r = analisarPagamento(ex.entrada, { fornecedor, historico, analisesAnteriores: [], hoje })
      expect(r.nivel).toBe(ex.esperado)
    })
  }

  it('explica o motivo: beneficiário diferente aparece como crítico', () => {
    const ex = exemplosDemo(historico, hoje).find((e) => e.id === 'adulterado')!
    const r = analisarPagamento(ex.entrada, { fornecedor: FORNECEDORES_DEMO[0], historico, analisesAnteriores: [], hoje })
    expect(r.checagens.find((c) => c.id === 'beneficiario')?.status).toBe('critico')
    expect(r.checagens.find((c) => c.id === 'banco')?.status).toBe('atencao')
  })

  it('sem fornecedor selecionado pede atenção', () => {
    const ex = exemplosDemo(historico, hoje)[0]
    const r = analisarPagamento({ ...ex.entrada, fornecedorId: undefined }, { historico, analisesAnteriores: [], hoje })
    expect(r.checagens.find((c) => c.id === 'fornecedor')?.status).toBe('atencao')
  })
})
