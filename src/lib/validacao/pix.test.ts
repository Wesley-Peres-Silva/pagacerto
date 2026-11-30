import { describe, expect, it } from 'vitest'
import { analisarPix, crc16, gerarPix, mascararChave, tipoDaChave } from './pix'

describe('Pix copia e cola', () => {
  it('CRC16-CCITT (vetor de teste "123456789" = 29B1)', () => {
    expect(crc16('123456789')).toBe('29B1')
  })

  it('lê um Pix gerado', () => {
    const payload = gerarPix({ chave: 'cobranca@tecnuvem.example', recebedor: 'TECNUVEM SOFTWARE', cidade: 'SAO PAULO', valor: 1490, txid: 'FAT1' })
    const r = analisarPix(payload)
    expect(r.valido).toBe(true)
    expect(r.chave).toBe('cobranca@tecnuvem.example')
    expect(r.tipoChave).toBe('email')
    expect(r.valor).toBe(1490)
    expect(r.recebedor).toBe('TECNUVEM SOFTWARE')
    expect(r.txid).toBe('FAT1')
  })

  it('detecta Pix alterado (CRC não confere)', () => {
    const payload = gerarPix({ chave: 'a@b.example', recebedor: 'EMPRESA', cidade: 'SP', valor: 10 })
    const alterado = payload.replace('10.00', '99.00')
    expect(analisarPix(alterado).valido).toBe(false)
  })

  it('rejeita texto que não é Pix', () => {
    expect(analisarPix('olá, me paga aí').valido).toBe(false)
  })

  it('identifica o tipo da chave e mascara dados pessoais', () => {
    expect(tipoDaChave('+5511987654321')).toBe('telefone')
    expect(tipoDaChave('7d2a4c1e-9b3f-4e8a-a1c5-3f6b2d9e0c47')).toBe('aleatoria')
    expect(tipoDaChave('12345678909')).toBe('cpf')
    expect(mascararChave('12345678909')).toBe('***.456.789-**')
    expect(mascararChave('joana@empresa.example')).toBe('jo***@empresa.example')
  })
})
