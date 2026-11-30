import { describe, expect, it } from 'vitest'
import { completarCnpj, formatarCnpj, validarCnpj } from './cnpj'

describe('CNPJ', () => {
  it('valida CNPJ numérico (formato antigo)', () => {
    expect(validarCnpj('11.222.333/0001-81')).toBe(true)
    expect(validarCnpj('11.222.333/0001-82')).toBe(false)
  })

  it('valida CNPJ alfanumérico (exemplo oficial da Receita)', () => {
    expect(validarCnpj('12.ABC.345/01DE-35')).toBe(true)
    expect(validarCnpj('12.ABC.345/01DE-36')).toBe(false)
  })

  it('aceita minúsculas e sem máscara', () => {
    expect(validarCnpj('12abc34501de35')).toBe(true)
  })

  it('rejeita sequências repetidas e tamanhos errados', () => {
    expect(validarCnpj('00000000000000')).toBe(false)
    expect(validarCnpj('1122233300018')).toBe(false)
    expect(validarCnpj('12ABC34501DEAB')).toBe(false)
  })

  it('completa a base com os dígitos verificadores', () => {
    expect(completarCnpj('112223330001')).toBe('11222333000181')
    expect(validarCnpj(completarCnpj('DEMOALFA0001'))).toBe(true)
    expect(formatarCnpj('12ABC34501DE35')).toBe('12.ABC.345/01DE-35')
  })
})
