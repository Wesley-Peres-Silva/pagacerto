/**
 * Leitura do Pix "copia e cola" (BR Code, padrão EMV® QRCPS do Banco Central).
 * O payload é uma sequência TLV: ID (2 dígitos) + tamanho (2 dígitos) + valor. Os dois últimos
 * campos são "6304" + CRC16-CCITT (polinômio 0x1021, valor inicial 0xFFFF) do payload inteiro.
 */

export type TipoChavePix = 'cpf' | 'cnpj' | 'email' | 'telefone' | 'aleatoria' | 'desconhecida'

export interface ResultadoPix {
  valido: boolean
  erros: string[]
  chave?: string
  tipoChave?: TipoChavePix
  /** Pix dinâmico: a cobrança vem de uma URL do PSP em vez de chave fixa. */
  urlCobranca?: string
  recebedor?: string
  cidade?: string
  valor?: number | null
  txid?: string
  descricao?: string
}

interface Campo {
  id: string
  valor: string
}

function lerTlv(s: string): Campo[] | null {
  const campos: Campo[] = []
  let i = 0
  while (i < s.length) {
    if (i + 4 > s.length) return null
    const id = s.slice(i, i + 2)
    const tam = Number(s.slice(i + 2, i + 4))
    if (!/^\d{2}$/.test(id) || Number.isNaN(tam) || i + 4 + tam > s.length) return null
    campos.push({ id, valor: s.slice(i + 4, i + 4 + tam) })
    i += 4 + tam
  }
  return campos
}

export function crc16(payload: string): string {
  let crc = 0xffff
  for (const byte of new TextEncoder().encode(payload)) {
    crc ^= byte << 8
    for (let b = 0; b < 8; b++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

export function tipoDaChave(chave: string): TipoChavePix {
  const c = chave.trim()
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return 'email'
  if (/^\+55\d{10,11}$/.test(c)) return 'telefone'
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return 'aleatoria'
  if (/^\d{11}$/.test(c)) return 'cpf'
  if (/^[0-9A-Z]{12}\d{2}$/.test(c)) return 'cnpj'
  return 'desconhecida'
}

export function analisarPix(entrada: string): ResultadoPix {
  const payload = entrada.trim()
  const erros: string[] = []
  const campos = lerTlv(payload)
  if (!campos || campos.length === 0) {
    return { valido: false, erros: ['Não parece um Pix copia e cola: a estrutura do código está quebrada.'] }
  }

  const get = (id: string) => campos.find((c) => c.id === id)?.valor
  const crcInformado = get('63')
  if (!crcInformado || !payload.endsWith(`6304${crcInformado}`)) {
    erros.push('Código sem o campo de verificação (CRC) no final.')
  } else if (crc16(payload.slice(0, -4)) !== crcInformado.toUpperCase()) {
    erros.push('O código de verificação (CRC) não confere: o Pix foi alterado ou copiado incompleto.')
  }

  const conta = lerTlv(get('26') ?? '') ?? []
  const sub = (id: string) => conta.find((c) => c.id === id)?.valor
  if (sub('00')?.toLowerCase() !== 'br.gov.bcb.pix') erros.push('Não é um Pix (identificador br.gov.bcb.pix ausente).')

  const adicionais = lerTlv(get('62') ?? '') ?? []
  const chave = sub('01')
  const valorTxt = get('54')
  return {
    valido: erros.length === 0,
    erros,
    chave,
    tipoChave: chave ? tipoDaChave(chave) : undefined,
    urlCobranca: sub('25'),
    descricao: sub('02'),
    recebedor: get('59'),
    cidade: get('60'),
    valor: valorTxt ? Number(valorTxt) : null,
    txid: adicionais.find((c) => c.id === '05')?.valor,
  }
}

const tlv = (id: string, valor: string) => `${id}${String(valor.length).padStart(2, '0')}${valor}`

/** Gera um Pix copia e cola estático válido — só para os dados FICTÍCIOS da demonstração e testes. */
export function gerarPix(p: { chave: string; recebedor: string; cidade: string; valor?: number; txid?: string }): string {
  const semCrc =
    tlv('00', '01') +
    tlv('26', tlv('00', 'br.gov.bcb.pix') + tlv('01', p.chave)) +
    tlv('52', '0000') +
    tlv('53', '986') +
    (p.valor != null ? tlv('54', p.valor.toFixed(2)) : '') +
    tlv('58', 'BR') +
    tlv('59', p.recebedor.slice(0, 25)) +
    tlv('60', p.cidade.slice(0, 15)) +
    tlv('62', tlv('05', p.txid ?? '***')) +
    '6304'
  return semCrc + crc16(semCrc)
}

/** Mascara a chave para exibição (LGPD): mostra só o necessário para o usuário reconhecer. */
export function mascararChave(chave: string): string {
  const tipo = tipoDaChave(chave)
  if (tipo === 'cpf') return `***.${chave.slice(3, 6)}.${chave.slice(6, 9)}-**`
  if (tipo === 'email') {
    const [u, d] = chave.split('@')
    return `${u.slice(0, 2)}***@${d}`
  }
  if (tipo === 'telefone') return `+55 ** *****-${chave.slice(-4)}`
  return chave
}
