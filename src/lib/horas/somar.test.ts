import { describe, expect, it } from 'vitest'
import { formatarDecimal, formatarHoras, somarHoras } from './somar'

describe('somarHoras', () => {
  it('soma uma coluna HH:MM colada do Excel, ignorando o cabeçalho e linhas vazias', () => {
    const r = somarHoras('Horas\n08:30\n07:45\n\n09:00\n')
    expect(r.validas).toBe(3)
    expect(r.ignoradas).toBe(1)
    expect(formatarHoras(r.totalSegundos)).toBe('25:15')
  })

  it('aceita segundos, mais de 24h e saldo negativo', () => {
    const r = somarHoras('8:30:30\n37:45\n-01:15')
    expect(formatarHoras(r.totalSegundos)).toBe('45:00:30')
  })

  it('aceita "8h30", "45min" e horas decimais com vírgula ou ponto', () => {
    const r = somarHoras('8h30\n45min\n1,5\n0.25')
    expect(formatarHoras(r.totalSegundos)).toBe('11:00')
  })

  it('usa só a hora quando o Excel cola data junto', () => {
    expect(formatarHoras(somarHoras('01/01/1900 08:30:00\n1900-01-01 01:30').totalSegundos)).toBe('10:00')
  })

  it('conta cada célula quando várias colunas são coladas', () => {
    expect(formatarHoras(somarHoras('08:00\t04:00\n02:00').totalSegundos)).toBe('14:00')
  })

  it('desconta horas negativas com espaço, sinal tipográfico, parênteses ou sinal no fim', () => {
    const r = somarHoras('08:00\n- 00:30\n−00:15\n– 00:15\n(01:00)\n00:30-\n-0:30')
    expect(r.ignoradas).toBe(0)
    expect(formatarHoras(r.totalSegundos)).toBe('05:00')
  })

  it('total negativo quando o saldo é negativo', () => {
    expect(formatarHoras(somarHoras('- 02:00\n01:30').totalSegundos)).toBe('-00:30')
  })

  it('separa o total das positivas e das negativas', () => {
    const r = somarHoras('08:00\n- 00:30\n02:15\n(01:00)')
    expect(formatarHoras(r.positivoSegundos)).toBe('10:15')
    expect(formatarHoras(r.negativoSegundos)).toBe('-01:30')
    expect(formatarHoras(r.totalSegundos)).toBe('08:45')
    expect([r.qtdPositivas, r.qtdNegativas]).toEqual([2, 2])
  })

  it('formata decimal em pt-BR', () => {
    expect(formatarDecimal(37.5 * 3600)).toBe('37,50')
    expect(formatarHoras(-90 * 60)).toBe('-01:30')
  })
})
