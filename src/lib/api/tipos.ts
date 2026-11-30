/**
 * Contrato da API. Hoje o front usa uma implementação simulada (lib/api/cliente.ts, dados no
 * navegador); o backend (Java/Spring ou .NET) vai expor exatamente estes formatos, então a troca
 * será só na camada do cliente.
 */

export interface Fornecedor {
  id: string
  razaoSocial: string
  nomeFantasia: string
  cnpj: string
  categoria: string
  /** Códigos COMPE dos bancos em que o fornecedor costuma emitir boletos. */
  bancosHabituais: string[]
  /** Chaves Pix conhecidas do fornecedor. */
  chavesPix: string[]
  criadoEm: string
}

export type NovoFornecedor = Omit<Fornecedor, 'id' | 'criadoEm'>

export type TipoPagamento = 'boleto' | 'pix'

/** Pagamento já realizado — base do histórico usado para detectar desvios. */
export interface Pagamento {
  id: string
  fornecedorId: string
  tipo: TipoPagamento
  valor: number
  banco?: string
  chavePix?: string
  linhaDigitavel?: string
  vencimento?: string
  pagoEm: string
}

export interface EntradaAnalise {
  tipo: TipoPagamento
  /** Linha digitável/código de barras ou Pix copia e cola. */
  conteudo: string
  fornecedorId?: string
  /** CNPJ do beneficiário impresso no boleto (o código de barras não traz o CNPJ). */
  cnpjBeneficiario?: string
}

export type NivelRisco = 'baixo' | 'medio' | 'alto'
export type StatusChecagem = 'ok' | 'info' | 'atencao' | 'critico'

export interface Checagem {
  id: string
  titulo: string
  status: StatusChecagem
  detalhe: string
}

export interface DadosExtraidos {
  valor?: number | null
  vencimento?: string | null
  banco?: { codigo: string; nome: string }
  recebedor?: string
  chavePix?: string
  cidade?: string
}

export interface ResultadoRisco {
  nivel: NivelRisco
  /** 0 a 100 — quanto maior, mais arriscado. */
  pontuacao: number
  resumo: string
  checagens: Checagem[]
  dados: DadosExtraidos
}

export type Decisao = 'pendente' | 'pago' | 'bloqueado'

export interface Analise {
  id: string
  criadaEm: string
  entrada: EntradaAnalise
  fornecedorNome?: string
  resultado: ResultadoRisco
  decisao: Decisao
}
