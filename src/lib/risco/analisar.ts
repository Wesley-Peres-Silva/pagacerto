/**
 * Motor de regras de risco: recebe o pagamento que a empresa está prestes a fazer e devolve um
 * parecer explicável — cada checagem diz o que foi verificado e por quê gerou alerta.
 * Regras determinísticas primeiro; a IA entra depois só para ler PDFs e redigir explicações.
 */
import type { Analise, Checagem, EntradaAnalise, Fornecedor, NivelRisco, Pagamento, ResultadoRisco } from '../api/tipos'
import { analisarBoleto } from '../validacao/boleto'
import { formatarCnpj, limparCnpj, mesmoCnpj, validarCnpj } from '../validacao/cnpj'
import { analisarPix, mascararChave } from '../validacao/pix'
import { formatarData, formatarMoeda } from '../formatar'

export interface ContextoAnalise {
  fornecedor?: Fornecedor
  historico: Pagamento[]
  analisesAnteriores: Analise[]
  hoje?: Date
}

const PESO = { critico: 45, atencao: 15, info: 0, ok: 0 } as const

const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/\b(LTDA|ME|EPP|SA|S\/A|EIRELI|COMERCIO|SERVICOS|DE|DA|DO|E)\b/g, ' ')
    .replace(/[^A-Z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2)

/** Quanto o nome do recebedor do Pix se parece com o nome do fornecedor (0 a 1). */
function semelhancaNome(a: string, b: string): number {
  const ta = new Set(normalizar(a))
  const tb = new Set(normalizar(b))
  if (!ta.size || !tb.size) return 0
  const comuns = [...ta].filter((t) => tb.has(t)).length
  return comuns / Math.min(ta.size, tb.size)
}

function diasEntre(aIso: string, b: Date): number {
  const [y, m, d] = aIso.split('-').map(Number)
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())) / 86_400_000)
}

export function analisarPagamento(entrada: EntradaAnalise, ctx: ContextoAnalise): ResultadoRisco {
  const hoje = ctx.hoje ?? new Date()
  const checagens: Checagem[] = []
  const add = (c: Checagem) => checagens.push(c)
  const { fornecedor } = ctx
  const historicoForn = fornecedor ? ctx.historico.filter((p) => p.fornecedorId === fornecedor.id) : []
  const dados: ResultadoRisco['dados'] = {}

  // 1) Documento ───────────────────────────────────────────────────────────────
  if (entrada.tipo === 'boleto') {
    const b = analisarBoleto(entrada.conteudo, hoje)
    dados.valor = b.valor
    dados.vencimento = b.vencimento
    dados.banco = b.banco
    add(
      b.valido
        ? { id: 'documento', titulo: 'Código do boleto íntegro', status: 'ok', detalhe: 'Todos os dígitos verificadores conferem.' }
        : { id: 'documento', titulo: 'Código do boleto com erro', status: 'critico', detalhe: b.erros.join(' ') + ' Um código adulterado ou digitado errado pode mandar o dinheiro para outra conta.' },
    )
  } else {
    const p = analisarPix(entrada.conteudo)
    dados.valor = p.valor
    dados.recebedor = p.recebedor
    dados.cidade = p.cidade
    dados.chavePix = p.chave ? mascararChave(p.chave) : undefined
    add(
      p.valido
        ? { id: 'documento', titulo: 'Pix copia e cola íntegro', status: 'ok', detalhe: 'A estrutura e o código de verificação (CRC) conferem.' }
        : { id: 'documento', titulo: 'Pix copia e cola com erro', status: 'critico', detalhe: p.erros.join(' ') },
    )

    // Recebedor x fornecedor
    if (fornecedor && p.chave) {
      const chaveConhecida = fornecedor.chavesPix.some((k) => k.trim().toLowerCase() === p.chave!.trim().toLowerCase())
      const chaveEhCnpjForn = p.tipoChave === 'cnpj' && mesmoCnpj(p.chave, fornecedor.cnpj)
      if (chaveConhecida || chaveEhCnpjForn) {
        add({ id: 'chave', titulo: 'Chave Pix conhecida', status: 'ok', detalhe: `A chave ${mascararChave(p.chave)} já está cadastrada para ${fornecedor.nomeFantasia}.` })
      } else if (p.tipoChave === 'cnpj') {
        add({ id: 'chave', titulo: 'Chave Pix é de OUTRO CNPJ', status: 'critico', detalhe: `A chave é o CNPJ ${formatarCnpj(p.chave)}, diferente do CNPJ do fornecedor (${formatarCnpj(fornecedor.cnpj)}).` })
      } else if (p.tipoChave === 'cpf') {
        add({ id: 'chave', titulo: 'Pix para pessoa física', status: 'critico', detalhe: `A chave é um CPF (${mascararChave(p.chave)}), mas o fornecedor é uma empresa. Golpistas costumam usar contas de pessoas físicas ("laranjas").` })
      } else {
        add({ id: 'chave', titulo: 'Chave Pix nunca usada com este fornecedor', status: 'atencao', detalhe: `A chave ${mascararChave(p.chave)} não está no cadastro de ${fornecedor.nomeFantasia}. Confirme por telefone com um contato conhecido antes de pagar.` })
      }
      if (p.recebedor) {
        const sim = Math.max(semelhancaNome(p.recebedor, fornecedor.razaoSocial), semelhancaNome(p.recebedor, fornecedor.nomeFantasia))
        add(
          sim >= 0.5
            ? { id: 'recebedor', titulo: 'Nome do recebedor confere', status: 'ok', detalhe: `"${p.recebedor}" corresponde a ${fornecedor.razaoSocial}.` }
            : { id: 'recebedor', titulo: 'Nome do recebedor diferente', status: 'critico', detalhe: `O Pix vai para "${p.recebedor}", que não se parece com ${fornecedor.razaoSocial}.` },
        )
      }
    }
  }

  // 2) Fornecedor ──────────────────────────────────────────────────────────────
  if (!fornecedor) {
    add({ id: 'fornecedor', titulo: 'Fornecedor não informado', status: 'atencao', detalhe: 'Sem saber a quem o pagamento se destina, não dá para comparar com o histórico. Selecione o fornecedor.' })
  }

  // 3) Beneficiário do boleto x fornecedor ─────────────────────────────────────
  if (entrada.tipo === 'boleto' && fornecedor) {
    const cnpjBenef = entrada.cnpjBeneficiario?.trim()
    if (!cnpjBenef) {
      add({ id: 'beneficiario', titulo: 'CNPJ do beneficiário não informado', status: 'info', detalhe: 'Informe o CNPJ impresso no boleto para conferir se o dinheiro vai mesmo para o fornecedor.' })
    } else if (!validarCnpj(cnpjBenef)) {
      add({ id: 'beneficiario', titulo: 'CNPJ do beneficiário inválido', status: 'critico', detalhe: `${cnpjBenef} não é um CNPJ válido — sinal comum de boleto falsificado.` })
    } else if (!mesmoCnpj(cnpjBenef, fornecedor.cnpj)) {
      add({ id: 'beneficiario', titulo: 'Beneficiário é OUTRA empresa', status: 'critico', detalhe: `O boleto paga ${formatarCnpj(cnpjBenef)}, mas o fornecedor é ${formatarCnpj(fornecedor.cnpj)}. É o padrão do "golpe do boleto adulterado".` })
    } else {
      add({ id: 'beneficiario', titulo: 'Beneficiário é o fornecedor', status: 'ok', detalhe: `CNPJ ${formatarCnpj(limparCnpj(cnpjBenef))} confere com o cadastro.` })
    }

    // 4) Banco habitual
    if (dados.banco) {
      if (fornecedor.bancosHabituais.includes(dados.banco.codigo)) {
        add({ id: 'banco', titulo: 'Banco habitual do fornecedor', status: 'ok', detalhe: `${fornecedor.nomeFantasia} costuma emitir boletos pelo ${dados.banco.nome}.` })
      } else {
        const usados = [...new Set(historicoForn.map((p) => p.banco).filter(Boolean))].length
        add({
          id: 'banco',
          titulo: 'Banco diferente do habitual',
          status: 'atencao',
          detalhe: `Este boleto é do ${dados.banco.nome}. ${usados ? `Nos últimos ${historicoForn.length} pagamentos, ${fornecedor.nomeFantasia} nunca usou esse banco.` : 'Não há histórico com esse banco.'} Troca de banco sem aviso é um dos primeiros sinais de fraude.`,
        })
      }
    }
  }

  // 5) Valor fora do padrão ────────────────────────────────────────────────────
  if (fornecedor && dados.valor && historicoForn.length >= 3) {
    const valores = historicoForn.map((p) => p.valor)
    const media = valores.reduce((a, b) => a + b, 0) / valores.length
    const maior = Math.max(...valores)
    if (dados.valor > maior && dados.valor > media * 1.8) {
      add({ id: 'valor', titulo: 'Valor muito acima do habitual', status: 'atencao', detalhe: `${formatarMoeda(dados.valor)} é ${(dados.valor / media).toFixed(1).replace('.', ',')}× a média dos últimos pagamentos (${formatarMoeda(media)}). O maior até hoje foi ${formatarMoeda(maior)}.` })
    } else {
      add({ id: 'valor', titulo: 'Valor dentro do padrão', status: 'ok', detalhe: `Média dos últimos ${valores.length} pagamentos: ${formatarMoeda(media)}.` })
    }
  }

  // 6) Duplicidade ─────────────────────────────────────────────────────────────
  const conteudo = entrada.conteudo.replace(/\s|\./g, '')
  const jaPago =
    ctx.historico.find((p) => p.linhaDigitavel && p.linhaDigitavel.replace(/\s|\./g, '') === conteudo) ??
    ctx.analisesAnteriores.find((a) => a.decisao === 'pago' && a.entrada.conteudo.replace(/\s|\./g, '') === conteudo)
  if (jaPago) {
    const quando = 'pagoEm' in jaPago ? jaPago.pagoEm : jaPago.criadaEm
    add({ id: 'duplicidade', titulo: 'Este documento JÁ FOI PAGO', status: 'critico', detalhe: `O mesmo código foi pago em ${formatarData(quando)}. Pagar de novo é prejuízo certo.` })
  } else if (fornecedor && dados.valor) {
    const parecido = historicoForn.find((p) => Math.abs(p.valor - dados.valor!) < 0.01 && Math.abs(diasEntre(p.pagoEm.slice(0, 10), hoje)) <= 20)
    if (parecido) {
      add({ id: 'duplicidade', titulo: 'Possível cobrança em dobro', status: 'atencao', detalhe: `Já houve um pagamento de ${formatarMoeda(parecido.valor)} para ${fornecedor.nomeFantasia} em ${formatarData(parecido.pagoEm)}. Confirme se não é a mesma nota.` })
    }
  }

  // 7) Vencimento ──────────────────────────────────────────────────────────────
  if (dados.vencimento) {
    const dias = diasEntre(dados.vencimento, hoje)
    if (dias < 0) add({ id: 'vencimento', titulo: 'Boleto vencido', status: 'info', detalhe: `Venceu em ${formatarData(dados.vencimento)}. Pode haver juros e multa; confira o valor atualizado com o fornecedor.` })
    else if (dias > 180) add({ id: 'vencimento', titulo: 'Vencimento muito distante', status: 'atencao', detalhe: `Vence só em ${formatarData(dados.vencimento)}. Vencimentos fora do comum aparecem em boletos falsos.` })
  }

  // Pontuação ─────────────────────────────────────────────────────────────────
  const pontuacao = Math.min(100, checagens.reduce((acc, c) => acc + PESO[c.status], 0))
  const nivel: NivelRisco = pontuacao >= 45 ? 'alto' : pontuacao >= 15 ? 'medio' : 'baixo'
  const criticos = checagens.filter((c) => c.status === 'critico')
  const atencoes = checagens.filter((c) => c.status === 'atencao')
  const resumo =
    nivel === 'alto'
      ? `Não pague antes de confirmar: ${criticos.map((c) => c.titulo.toLowerCase()).join('; ') || atencoes.map((c) => c.titulo.toLowerCase()).join('; ')}.`
      : nivel === 'medio'
        ? `Pagamento com pontos de atenção: ${atencoes.map((c) => c.titulo.toLowerCase()).join('; ')}. Vale confirmar com o fornecedor.`
        : 'Nenhum sinal de fraude encontrado nas checagens feitas.'

  return { nivel, pontuacao, resumo, checagens, dados }
}
