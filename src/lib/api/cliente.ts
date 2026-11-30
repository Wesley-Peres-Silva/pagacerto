/**
 * Cliente da API — implementação SIMULADA, com os dados guardados no navegador (localStorage).
 * As assinaturas são o contrato que o backend vai cumprir; para ligar no backend real, basta
 * trocar o corpo destas funções por chamadas HTTP (fetch) mantendo os mesmos tipos.
 */
import { auth } from '../auth/auth'
import { analisarPagamento } from '../risco/analisar'
import { FORNECEDORES_DEMO, analisesDemo, historicoDemo } from './dados-demo'
import type { Analise, Decisao, EntradaAnalise, Fornecedor, NovoFornecedor, Pagamento } from './tipos'

interface Banco {
  versao: 1
  fornecedores: Fornecedor[]
  pagamentos: Pagamento[]
  analises: Analise[]
}

/** Cada usuário (empresa) tem seus próprios dados — no backend isso vira o tenant. */
const usuarioId = () => auth.sessaoAtual()?.usuario.id ?? 'anonimo'
const chave = () => `pagacerto:v2:${usuarioId()}`
let memoria: Banco | null = null
let memoriaDe = ''

/** A conta de demonstração já nasce com 30 dias de análises; contas novas começam vazias. */
function semente(comExemplos = usuarioId() === 'u-demo'): Banco {
  const pagamentos = historicoDemo()
  return { versao: 1, fornecedores: structuredClone(FORNECEDORES_DEMO), pagamentos, analises: comExemplos ? analisesDemo(pagamentos) : [] }
}

function carregar(): Banco {
  const k = chave()
  if (memoria && memoriaDe === k) return memoria
  memoriaDe = k
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(k) : null
    memoria = raw ? (JSON.parse(raw) as Banco) : semente()
  } catch {
    memoria = semente()
  }
  return memoria
}

function salvar(db: Banco) {
  memoria = db
  try {
    window.localStorage.setItem(chave(), JSON.stringify(db))
  } catch {
    /* navegador sem storage (aba anônima etc.): segue só em memória */
  }
}

/** Simula a latência de rede para a interface tratar estados de carregamento desde já. */
const rede = <T,>(valor: T, ms = 250) => new Promise<T>((ok) => setTimeout(() => ok(structuredClone(valor)), ms))

const novoId = (prefixo: string) => `${prefixo}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`

export const api = {
  async listarFornecedores(): Promise<Fornecedor[]> {
    return rede([...carregar().fornecedores].sort((a, b) => a.nomeFantasia.localeCompare(b.nomeFantasia)))
  },

  async criarFornecedor(dados: NovoFornecedor): Promise<Fornecedor> {
    const db = carregar()
    const f: Fornecedor = { ...dados, id: novoId('f'), criadoEm: new Date().toISOString() }
    salvar({ ...db, fornecedores: [...db.fornecedores, f] })
    return rede(f)
  },

  async removerFornecedor(id: string): Promise<void> {
    const db = carregar()
    salvar({ ...db, fornecedores: db.fornecedores.filter((f) => f.id !== id) })
    return rede(undefined)
  },

  async listarPagamentos(): Promise<Pagamento[]> {
    return rede(carregar().pagamentos)
  },

  async listarAnalises(): Promise<Analise[]> {
    return rede([...carregar().analises].sort((a, b) => b.criadaEm.localeCompare(a.criadaEm)))
  },

  /** POST /analises — roda o motor de risco e guarda o parecer. */
  async analisar(entrada: EntradaAnalise): Promise<Analise> {
    const db = carregar()
    const fornecedor = db.fornecedores.find((f) => f.id === entrada.fornecedorId)
    const resultado = analisarPagamento(entrada, { fornecedor, historico: db.pagamentos, analisesAnteriores: db.analises })
    const analise: Analise = {
      id: novoId('a'),
      criadaEm: new Date().toISOString(),
      entrada,
      fornecedorNome: fornecedor?.nomeFantasia,
      resultado,
      decisao: 'pendente',
    }
    salvar({ ...db, analises: [analise, ...db.analises] })
    return rede(analise, 700)
  },

  /** PATCH /analises/:id — registra se o financeiro pagou ou bloqueou. Pago entra no histórico. */
  async decidir(id: string, decisao: Decisao): Promise<Analise> {
    const db = carregar()
    const a = db.analises.find((x) => x.id === id)
    if (!a) throw new Error('Análise não encontrada')
    const atualizada = { ...a, decisao }
    let pagamentos = db.pagamentos
    if (decisao === 'pago' && a.entrada.fornecedorId && a.resultado.dados.valor) {
      pagamentos = [
        ...pagamentos,
        {
          id: novoId('p'),
          fornecedorId: a.entrada.fornecedorId,
          tipo: a.entrada.tipo,
          valor: a.resultado.dados.valor,
          banco: a.resultado.dados.banco?.codigo,
          linhaDigitavel: a.entrada.tipo === 'boleto' ? a.entrada.conteudo : undefined,
          vencimento: a.resultado.dados.vencimento ?? undefined,
          pagoEm: new Date().toISOString(),
        },
      ]
    }
    salvar({ ...db, pagamentos, analises: db.analises.map((x) => (x.id === id ? atualizada : x)) })
    return rede(atualizada)
  },

  /** Volta tudo para os dados de demonstração. */
  async restaurarDemo(): Promise<void> {
    salvar(semente(true))
    return rede(undefined)
  },
}
