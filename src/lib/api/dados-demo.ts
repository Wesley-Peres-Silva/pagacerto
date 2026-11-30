/**
 * Dados 100% FICTÍCIOS para a demonstração. Os CNPJs usam o formato alfanumérico com o prefixo
 * "DEMO" (válidos no cálculo, mas obviamente inventados) e os e-mails usam o domínio reservado
 * ".example" (RFC 2606), para não coincidir com empresas ou pessoas reais.
 */
import { completarCnpj } from '../validacao/cnpj'
import { gerarLinhaDigitavel } from '../validacao/boleto'
import { gerarPix } from '../validacao/pix'
import { isoLocal } from '../formatar'
import { analisarPagamento } from '../risco/analisar'
import type { Analise, EntradaAnalise, Fornecedor, Pagamento } from './tipos'

const criado = '2026-06-01T09:00:00.000Z'

export const FORNECEDORES_DEMO: Fornecedor[] = [
  {
    id: 'f-alfa',
    razaoSocial: 'Alfa Embalagens Demonstração Ltda',
    nomeFantasia: 'Alfa Embalagens',
    cnpj: completarCnpj('DEMOALFA0001'),
    categoria: 'Embalagens',
    bancosHabituais: ['341'],
    chavesPix: ['financeiro@alfa-embalagens.example'],
    criadoEm: criado,
  },
  {
    id: 'f-rota',
    razaoSocial: 'Rota Sul Combustíveis Demonstração Ltda',
    nomeFantasia: 'Rota Sul Combustíveis',
    cnpj: completarCnpj('DEMOROTA0001'),
    categoria: 'Combustível',
    bancosHabituais: ['001', '237'],
    chavesPix: [completarCnpj('DEMOROTA0001')],
    criadoEm: criado,
  },
  {
    id: 'f-tec',
    razaoSocial: 'TecNuvem Software Demonstração Ltda',
    nomeFantasia: 'TecNuvem',
    cnpj: completarCnpj('DEMOTECN0001'),
    categoria: 'Software',
    bancosHabituais: ['077'],
    chavesPix: ['cobranca@tecnuvem.example'],
    criadoEm: criado,
  },
  {
    id: 'f-limpa',
    razaoSocial: 'Limpa Bem Serviços Demonstração Ltda',
    nomeFantasia: 'Limpa Bem',
    cnpj: completarCnpj('DEMOLIMP0001'),
    categoria: 'Limpeza',
    bancosHabituais: ['104'],
    chavesPix: ['7d2a4c1e-9b3f-4e8a-a1c5-3f6b2d9e0c47'],
    criadoEm: criado,
  },
  {
    id: 'f-papel',
    razaoSocial: 'Papelaria Central Demonstração Ltda',
    nomeFantasia: 'Papelaria Central',
    cnpj: completarCnpj('DEMOPAPE0001'),
    categoria: 'Escritório',
    bancosHabituais: ['756'],
    chavesPix: ['vendas@papelaria-central.example'],
    criadoEm: criado,
  },
]

/** CNPJ "do golpista" usado nos exemplos de fraude. */
export const CNPJ_GOLPE = completarCnpj('DEMOXYZ90001')

const campoLivre = (n: number) => String(1234500000 + n * 7919).padStart(25, '0')

/** Histórico de pagamentos dos últimos meses, gerado a partir de hoje. */
export function historicoDemo(hoje = new Date()): Pagamento[] {
  const padroes: Array<{ forn: string; tipo: 'boleto' | 'pix'; banco?: string; chave?: string; valores: number[] }> = [
    { forn: 'f-alfa', tipo: 'boleto', banco: '341', valores: [3180.4, 2950, 3320.15, 3045.9, 3210, 2990.6] },
    { forn: 'f-rota', tipo: 'boleto', banco: '001', valores: [8420.55, 9110.3, 8760, 9025.75, 8890.1, 9240] },
    { forn: 'f-tec', tipo: 'pix', chave: 'cobranca@tecnuvem.example', valores: [1490, 1490, 1490, 1490, 1490, 1490] },
    { forn: 'f-limpa', tipo: 'boleto', banco: '104', valores: [2200, 2200, 2350, 2200, 2200, 2350] },
    { forn: 'f-papel', tipo: 'boleto', banco: '756', valores: [412.3, 389.9, 455, 398.45, 430.2, 402.8] },
  ]
  const out: Pagamento[] = []
  let n = 0
  for (const p of padroes) {
    p.valores.forEach((valor, i) => {
      const pagoEm = isoLocal(-30 * (6 - i) - 3, hoje)
      n++
      out.push({
        id: `h-${n}`,
        fornecedorId: p.forn,
        tipo: p.tipo,
        valor,
        banco: p.banco,
        chavePix: p.chave,
        linhaDigitavel: p.banco ? gerarLinhaDigitavel({ banco: p.banco, valor, vencimento: pagoEm, campoLivre: campoLivre(n) }) : undefined,
        vencimento: p.banco ? pagoEm : undefined,
        pagoEm: `${pagoEm}T10:00:00.000Z`,
      })
    })
  }
  return out
}

export interface ExemploDemo {
  id: string
  titulo: string
  descricao: string
  esperado: 'baixo' | 'medio' | 'alto'
  entrada: EntradaAnalise
}

/** Cenários prontos para a demonstração (vídeo do LinkedIn, conversas com clientes). */
export function exemplosDemo(historico: Pagamento[], hoje = new Date()): ExemploDemo[] {
  const alfa = FORNECEDORES_DEMO[0]
  const venc = isoLocal(5, hoje)
  const legitimo = gerarLinhaDigitavel({ banco: '341', valor: 3150.8, vencimento: venc, campoLivre: '9876543210123456789012345' })
  const adulterado = gerarLinhaDigitavel({ banco: '260', valor: 3150.8, vencimento: venc, campoLivre: '5550001112223334445556667' })
  const digitoErrado = legitimo.replace(/^(\d{4})\d/, (_m, a) => `${a}${(Number(legitimo[4]) + 3) % 10}`)
  const jaPago = historico.find((h) => h.fornecedorId === 'f-rota' && h.linhaDigitavel)!
  return [
    {
      id: 'ok',
      titulo: 'Boleto legítimo',
      descricao: 'Alfa Embalagens, banco e valor de sempre.',
      esperado: 'baixo',
      entrada: { tipo: 'boleto', conteudo: legitimo, fornecedorId: alfa.id, cnpjBeneficiario: alfa.cnpj },
    },
    {
      id: 'adulterado',
      titulo: 'Boleto adulterado',
      descricao: 'Mesmo valor, mas outro banco e outro beneficiário.',
      esperado: 'alto',
      entrada: { tipo: 'boleto', conteudo: adulterado, fornecedorId: alfa.id, cnpjBeneficiario: CNPJ_GOLPE },
    },
    {
      id: 'digito',
      titulo: 'Linha digitável alterada',
      descricao: 'Um número trocado no código do boleto.',
      esperado: 'alto',
      entrada: { tipo: 'boleto', conteudo: digitoErrado, fornecedorId: alfa.id, cnpjBeneficiario: alfa.cnpj },
    },
    {
      id: 'duplicado',
      titulo: 'Boleto já pago',
      descricao: 'Rota Sul: o mesmo boleto de um mês anterior.',
      esperado: 'alto',
      entrada: { tipo: 'boleto', conteudo: jaPago.linhaDigitavel!, fornecedorId: 'f-rota', cnpjBeneficiario: FORNECEDORES_DEMO[1].cnpj },
    },
    {
      id: 'pix-ok',
      titulo: 'Pix legítimo',
      descricao: 'TecNuvem, chave cadastrada.',
      esperado: 'baixo',
      entrada: {
        tipo: 'pix',
        conteudo: gerarPix({ chave: 'cobranca@tecnuvem.example', recebedor: 'TECNUVEM SOFTWARE DEMO', cidade: 'SAO PAULO', valor: 1490, txid: 'FAT2026TEC' }),
        fornecedorId: 'f-tec',
      },
    },
    {
      id: 'pix-golpe',
      titulo: 'Pix para pessoa física',
      descricao: '"Atualização de dados bancários" da TecNuvem.',
      esperado: 'alto',
      entrada: {
        tipo: 'pix',
        conteudo: gerarPix({ chave: '00000000191', recebedor: 'FULANO DE TAL', cidade: 'SAO PAULO', valor: 1490, txid: 'URGENTE' }),
        fornecedorId: 'f-tec',
      },
    },
  ]
}

// ─── análises de demonstração (30 dias) ──────────────────────────────────────

/** Gerador pseudoaleatório com semente fixa: a demo sai igual sempre, sem depender de Math.random. */
function aleatorio(semente: number) {
  let s = semente >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

/**
 * Gera ~30 dias de análises já feitas, para o painel da conta de demonstração abrir "vivo".
 * A maioria é legítima; algumas são golpes bloqueados e duas ficam pendentes pedindo atenção.
 */
export function analisesDemo(historico: Pagamento[], hoje = new Date()): Analise[] {
  const rnd = aleatorio(20261130)
  const forn = FORNECEDORES_DEMO
  const media = (id: string) => {
    const v = historico.filter((h) => h.fornecedorId === id).map((h) => h.valor)
    return v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)
  }
  const out: Analise[] = []
  let n = 0

  const registrar = (dias: number, hora: number, entrada: EntradaAnalise, decisao: Analise['decisao']) => {
    const quando = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - dias, hora, Math.floor(rnd() * 60))
    const fornecedor = forn.find((f) => f.id === entrada.fornecedorId)
    const resultado = analisarPagamento(entrada, { fornecedor, historico, analisesAnteriores: [], hoje: quando })
    out.push({ id: `a-demo-${++n}`, criadaEm: quando.toISOString(), entrada, fornecedorNome: fornecedor?.nomeFantasia, resultado, decisao })
  }

  for (let d = 29; d >= 0; d--) {
    const dia = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - d)
    if (dia.getDay() === 0) continue // domingo sem movimento
    const qtd = 1 + Math.floor(rnd() * 3)
    for (let i = 0; i < qtd; i++) {
      const f = forn[Math.floor(rnd() * forn.length)]
      const venc = isoLocal(3 + Math.floor(rnd() * 10), dia)
      const valor = Math.round(media(f.id) * (0.85 + rnd() * 0.3) * 100) / 100
      const sorte = rnd()
      const hora = 8 + Math.floor(rnd() * 10)
      if (f.id === 'f-tec') {
        // TecNuvem cobra por Pix
        const golpe = sorte < 0.15
        registrar(d, hora, {
          tipo: 'pix',
          fornecedorId: f.id,
          conteudo: golpe
            ? gerarPix({ chave: '00000000191', recebedor: 'FULANO DE TAL', cidade: 'SAO PAULO', valor, txid: `URG${n}` })
            : gerarPix({ chave: 'cobranca@tecnuvem.example', recebedor: 'TECNUVEM SOFTWARE DEMO', cidade: 'SAO PAULO', valor, txid: `FAT${n}` }),
        }, golpe ? 'bloqueado' : 'pago')
        continue
      }
      const banco = f.bancosHabituais[0]
      if (sorte < 0.12) {
        // boleto adulterado: outro banco e outro beneficiário
        registrar(d, hora, { tipo: 'boleto', fornecedorId: f.id, cnpjBeneficiario: CNPJ_GOLPE, conteudo: gerarLinhaDigitavel({ banco: '260', valor, vencimento: venc, campoLivre: String(900000 + n * 37) }) }, 'bloqueado')
      } else if (sorte < 0.2) {
        // valor bem acima do habitual (risco médio) — confirmado com o fornecedor e pago
        const alto = Math.round(media(f.id) * 2.6 * 100) / 100
        registrar(d, hora, { tipo: 'boleto', fornecedorId: f.id, cnpjBeneficiario: f.cnpj, conteudo: gerarLinhaDigitavel({ banco, valor: alto, vencimento: venc, campoLivre: String(700000 + n * 41) }) }, 'pago')
      } else {
        registrar(d, hora, { tipo: 'boleto', fornecedorId: f.id, cnpjBeneficiario: f.cnpj, conteudo: gerarLinhaDigitavel({ banco, valor, vencimento: venc, campoLivre: String(500000 + n * 53) }) }, 'pago')
      }
    }
  }

  // duas pendências de hoje, para a área "Precisa da sua atenção"
  const alfa = forn[0]
  registrar(0, 9, { tipo: 'boleto', fornecedorId: alfa.id, cnpjBeneficiario: CNPJ_GOLPE, conteudo: gerarLinhaDigitavel({ banco: '260', valor: 3290.4, vencimento: isoLocal(2, hoje), campoLivre: '4440001112223334445556667' }) }, 'pendente')
  const papel = forn[4]
  registrar(0, 10, { tipo: 'boleto', fornecedorId: papel.id, cnpjBeneficiario: papel.cnpj, conteudo: gerarLinhaDigitavel({ banco: '756', valor: 1180, vencimento: isoLocal(4, hoje), campoLivre: '3330001112223334445556667' }) }, 'pendente')

  return out.sort((a, b) => b.criadaEm.localeCompare(a.criadaEm))
}
