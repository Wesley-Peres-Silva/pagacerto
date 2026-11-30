/**
 * Autenticação — implementação SIMULADA no navegador para a demonstração.
 *
 * ⚠️ Não é segurança de verdade: tudo roda no cliente. Serve para desenhar o fluxo e o contrato
 * (POST /auth/cadastro, POST /auth/login, POST /auth/logout, GET /auth/sessao) que o backend vai
 * implementar com hash forte (bcrypt/Argon2), JWT/cookie httpOnly e rate limit no servidor.
 *
 * Mesmo simulado, segue as boas práticas que o backend terá:
 * - senha nunca guardada em texto: PBKDF2-SHA256 com sal aleatório (Web Crypto);
 * - mensagem de erro genérica (não revela se o e-mail existe);
 * - bloqueio temporário após tentativas erradas;
 * - sessão com expiração ("lembrar de mim" = 30 dias; senão, só a aba atual por 8 h).
 */

export interface Usuario {
  id: string
  nome: string
  email: string
  empresa: string
  criadoEm: string
}

interface UsuarioArmazenado extends Usuario {
  senhaHash: string
  sal: string
}

export interface Sessao {
  token: string
  usuario: Usuario
  expiraEm: string
}

export class ErroAuth extends Error {}

const CHAVE_USUARIOS = 'pagacerto:usuarios'
const CHAVE_SESSAO = 'pagacerto:sessao'
const CHAVE_TENTATIVAS = 'pagacerto:tentativas'
const MAX_TENTATIVAS = 5
const BLOQUEIO_MS = 60_000
const ITERACOES = 120_000

export const USUARIO_DEMO = { email: 'demo@pagacerto.example', senha: 'demo1234', nome: 'Usuário Demonstração', empresa: 'Empresa Demonstração Ltda' }

// ─── utilitários ─────────────────────────────────────────────────────────────

const hex = (buf: ArrayBuffer | Uint8Array) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('')
const deHex = (h: string) => new Uint8Array(h.match(/../g)!.map((b) => parseInt(b, 16)))
const normalizarEmail = (e: string) => e.trim().toLowerCase()
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

async function hashSenha(senha: string, salHex: string): Promise<string> {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: deHex(salHex), iterations: ITERACOES, hash: 'SHA-256' }, chave, 256)
  return hex(bits)
}

/** Comparação em tempo constante (evita vazar informação pelo tempo de resposta). */
function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let dif = 0
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return dif === 0
}

function ler<T>(storage: Storage | undefined, chave: string, padrao: T): T {
  try {
    const raw = storage?.getItem(chave)
    return raw ? (JSON.parse(raw) as T) : padrao
  } catch {
    return padrao
  }
}

function gravar(storage: Storage | undefined, chave: string, valor: unknown) {
  try {
    storage?.setItem(chave, JSON.stringify(valor))
  } catch {
    /* storage indisponível (aba anônima etc.) */
  }
}

const local = () => (typeof window !== 'undefined' ? window.localStorage : undefined)
const aba = () => (typeof window !== 'undefined' ? window.sessionStorage : undefined)

async function usuarios(): Promise<UsuarioArmazenado[]> {
  const lista = ler<UsuarioArmazenado[]>(local(), CHAVE_USUARIOS, [])
  if (!lista.some((u) => u.email === USUARIO_DEMO.email)) {
    const sal = hex(crypto.getRandomValues(new Uint8Array(16)))
    lista.push({
      id: 'u-demo',
      nome: USUARIO_DEMO.nome,
      email: USUARIO_DEMO.email,
      empresa: USUARIO_DEMO.empresa,
      criadoEm: new Date().toISOString(),
      sal,
      senhaHash: await hashSenha(USUARIO_DEMO.senha, sal),
    })
    gravar(local(), CHAVE_USUARIOS, lista)
  }
  return lista
}

const publico = ({ id, nome, email, empresa, criadoEm }: UsuarioArmazenado): Usuario => ({ id, nome, email, empresa, criadoEm })

function abrirSessao(u: UsuarioArmazenado, lembrar: boolean): Sessao {
  const duracao = lembrar ? 30 * 86_400_000 : 8 * 3_600_000
  const sessao: Sessao = {
    token: hex(crypto.getRandomValues(new Uint8Array(24))),
    usuario: publico(u),
    expiraEm: new Date(Date.now() + duracao).toISOString(),
  }
  // "lembrar" sobrevive ao fechar o navegador; senão, só vale para a aba
  gravar(lembrar ? local() : aba(), CHAVE_SESSAO, sessao)
  window.dispatchEvent(new Event('pagacerto:sessao'))
  return sessao
}

// ─── validações ──────────────────────────────────────────────────────────────

export function validarSenha(senha: string): string | null {
  if (senha.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.'
  if (!/[A-Za-z]/.test(senha) || !/\d/.test(senha)) return 'Use letras e números na senha.'
  return null
}

export function validarEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

// ─── API pública ─────────────────────────────────────────────────────────────

export const auth = {
  /** POST /auth/cadastro */
  async cadastrar(dados: { nome: string; empresa: string; email: string; senha: string }): Promise<Sessao> {
    await esperar(400)
    const email = normalizarEmail(dados.email)
    if (!dados.nome.trim() || !dados.empresa.trim()) throw new ErroAuth('Preencha nome e empresa.')
    if (!validarEmail(email)) throw new ErroAuth('Informe um e-mail válido.')
    const erroSenha = validarSenha(dados.senha)
    if (erroSenha) throw new ErroAuth(erroSenha)
    const lista = await usuarios()
    if (lista.some((u) => u.email === email)) throw new ErroAuth('Não foi possível criar a conta com esse e-mail. Tente entrar ou use outro e-mail.')
    const sal = hex(crypto.getRandomValues(new Uint8Array(16)))
    const novo: UsuarioArmazenado = {
      id: `u-${hex(crypto.getRandomValues(new Uint8Array(6)))}`,
      nome: dados.nome.trim(),
      empresa: dados.empresa.trim(),
      email,
      criadoEm: new Date().toISOString(),
      sal,
      senhaHash: await hashSenha(dados.senha, sal),
    }
    gravar(local(), CHAVE_USUARIOS, [...lista, novo])
    return abrirSessao(novo, false)
  },

  /** POST /auth/login */
  async entrar(emailInformado: string, senha: string, lembrar: boolean): Promise<Sessao> {
    const email = normalizarEmail(emailInformado)
    const tentativas = ler<Record<string, { n: number; ate?: number }>>(local(), CHAVE_TENTATIVAS, {})
    const t = tentativas[email] ?? { n: 0 }
    if (t.ate && t.ate > Date.now()) {
      const s = Math.ceil((t.ate - Date.now()) / 1000)
      throw new ErroAuth(`Muitas tentativas. Aguarde ${s} s e tente de novo.`)
    }
    await esperar(400)
    const u = (await usuarios()).find((x) => x.email === email)
    // calcula o hash mesmo sem usuário, para o tempo de resposta não denunciar e-mails inexistentes
    const hash = await hashSenha(senha, u?.sal ?? '00'.repeat(16))
    if (!u || !iguais(hash, u.senhaHash)) {
      const n = (t.ate ? 0 : t.n) + 1
      tentativas[email] = n >= MAX_TENTATIVAS ? { n: 0, ate: Date.now() + BLOQUEIO_MS } : { n }
      gravar(local(), CHAVE_TENTATIVAS, tentativas)
      throw new ErroAuth(n >= MAX_TENTATIVAS ? 'Muitas tentativas. Aguarde 1 minuto e tente de novo.' : 'E-mail ou senha incorretos.')
    }
    delete tentativas[email]
    gravar(local(), CHAVE_TENTATIVAS, tentativas)
    return abrirSessao(u, lembrar)
  },

  /** POST /auth/logout */
  sair() {
    try {
      local()?.removeItem(CHAVE_SESSAO)
      aba()?.removeItem(CHAVE_SESSAO)
    } catch {
      /* ignora */
    }
    window.dispatchEvent(new Event('pagacerto:sessao'))
  },

  /** GET /auth/sessao — devolve a sessão válida ou null (e apaga a expirada). */
  sessaoAtual(): Sessao | null {
    const s = ler<Sessao | null>(aba(), CHAVE_SESSAO, null) ?? ler<Sessao | null>(local(), CHAVE_SESSAO, null)
    if (!s) return null
    if (new Date(s.expiraEm).getTime() <= Date.now()) {
      auth.sair()
      return null
    }
    return s
  },
}
