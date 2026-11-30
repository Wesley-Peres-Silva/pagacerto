import { describe, expect, it } from 'vitest'
import { analisesDemo, historicoDemo } from '../api/dados-demo'
import { contar, noPeriodo, serieDiaria, variacao } from './metricas'

const hoje = new Date('2026-11-30T15:00:00')
const analises = analisesDemo(historicoDemo(hoje), hoje)

describe('dados de demonstração do painel', () => {
  it('geram uma mistura realista de riscos e decisões', () => {
    expect(analises.length).toBeGreaterThan(30)
    expect(contar(analises, 'alto')).toBeGreaterThan(2)
    expect(contar(analises, 'baixo')).toBeGreaterThan(contar(analises, 'alto'))
    expect(analises.filter((a) => a.decisao === 'pendente')).toHaveLength(2)
    expect(analises.filter((a) => a.decisao === 'bloqueado').every((a) => a.resultado.nivel === 'alto')).toBe(true)
  })

  it('são determinísticos (a demo sai igual sempre)', () => {
    const outra = analisesDemo(historicoDemo(hoje), hoje)
    expect(outra.map((a) => a.resultado.nivel)).toEqual(analises.map((a) => a.resultado.nivel))
  })
})

describe('métricas', () => {
  it('série diária cobre o período e soma todas as análises', () => {
    const serie = serieDiaria(analises, 30, hoje)
    expect(serie).toHaveLength(30)
    const total = serie.reduce((a, p) => a + p.baixo + p.medio + p.alto, 0)
    expect(total).toBe(noPeriodo(analises, 30, 0, hoje).length)
  })

  it('variação percentual', () => {
    expect(variacao(150, 100)).toBe(50)
    expect(variacao(10, 0)).toBeNull()
  })
})
