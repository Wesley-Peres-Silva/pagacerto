'use client'

import { useEffect, useMemo, useState } from 'react'
import { Barcode, Check, ClipboardPaste, Loader2, QrCode, RotateCcw, ScanSearch, Sparkles } from 'lucide-react'
import { ResultadoAnalise } from '@/components/resultado-analise'
import { NivelBadge } from '@/components/risco'
import { api } from '@/lib/api/cliente'
import { exemplosDemo, type ExemploDemo } from '@/lib/api/dados-demo'
import type { Analise, Decisao, Fornecedor, Pagamento, TipoPagamento } from '@/lib/api/tipos'
import { formatarCnpj } from '@/lib/validacao/cnpj'
import { cn } from '@/lib/utils'

const campo =
  'w-full rounded-2xl border border-input bg-background px-4 text-sm outline-none transition focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15'

const ETAPAS: Record<TipoPagamento, string[]> = {
  boleto: ['Lendo o código de barras', 'Validando os dígitos verificadores', 'Conferindo o beneficiário', 'Comparando com o histórico do fornecedor', 'Montando o parecer'],
  pix: ['Lendo o Pix copia e cola', 'Validando o código de verificação (CRC)', 'Conferindo a chave e o recebedor', 'Comparando com o histórico do fornecedor', 'Montando o parecer'],
}
const PASSO_MS = 320

const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms))

export default function AnalisarPage() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])
  const [historico, setHistorico] = useState<Pagamento[]>([])
  const [tipo, setTipo] = useState<TipoPagamento>('boleto')
  const [conteudo, setConteudo] = useState('')
  const [fornecedorId, setFornecedorId] = useState('')
  const [cnpjBeneficiario, setCnpjBeneficiario] = useState('')
  const [etapa, setEtapa] = useState(-1) // -1 = parado
  const [decidindo, setDecidindo] = useState(false)
  const [resultado, setResultado] = useState<Analise | null>(null)
  const analisando = etapa >= 0

  useEffect(() => {
    api.listarFornecedores().then(setFornecedores)
    api.listarPagamentos().then(setHistorico)
  }, [])

  const exemplos = useMemo(() => (historico.length ? exemplosDemo(historico) : []), [historico])

  function usarExemplo(ex: ExemploDemo) {
    setTipo(ex.entrada.tipo)
    setConteudo(ex.entrada.conteudo)
    setFornecedorId(ex.entrada.fornecedorId ?? '')
    setCnpjBeneficiario(ex.entrada.cnpjBeneficiario ? formatarCnpj(ex.entrada.cnpjBeneficiario) : '')
    setResultado(null)
  }

  async function colar() {
    try {
      const txt = await navigator.clipboard.readText()
      if (txt) setConteudo(txt.trim())
    } catch {
      /* navegador sem permissão de leitura — o usuário cola manualmente */
    }
  }

  function limpar() {
    setConteudo('')
    setCnpjBeneficiario('')
    setResultado(null)
  }

  async function analisar(e: React.FormEvent) {
    e.preventDefault()
    if (!conteudo.trim() || analisando) return
    setResultado(null)
    const reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const chamada = api.analisar({
      tipo,
      conteudo: conteudo.trim(),
      fornecedorId: fornecedorId || undefined,
      cnpjBeneficiario: tipo === 'boleto' && cnpjBeneficiario.trim() ? cnpjBeneficiario.trim() : undefined,
    })
    for (let i = 0; i < ETAPAS[tipo].length; i++) {
      setEtapa(i)
      await esperar(reduzido ? 0 : PASSO_MS)
    }
    const a = await chamada
    setEtapa(-1)
    setResultado(a)
    requestAnimationFrame(() => document.getElementById('resultado')?.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' }))
  }

  async function decidir(d: Decisao) {
    if (!resultado) return
    setDecidindo(true)
    try {
      setResultado(await api.decidir(resultado.id, d))
      if (d === 'pago') api.listarPagamentos().then(setHistorico)
    } finally {
      setDecidindo(false)
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-sm font-semibold text-primary">Conferência antes de pagar</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">Analisar pagamento</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">Cole o boleto ou o Pix. Em segundos você sabe se pode pagar — e por quê.</p>
      </header>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* scanner */}
        <section className="card-interativo relative overflow-hidden rounded-[28px] border bg-background p-5 sm:p-7">
          <div aria-hidden className="pointer-events-none absolute -top-24 -right-24 size-72 rounded-full bg-primary/10 blur-3xl" />
          <form onSubmit={analisar} className="relative flex flex-col gap-6">
            <div role="radiogroup" aria-label="Tipo de pagamento" className="grid w-full grid-cols-2 gap-2 rounded-2xl bg-muted p-1.5 sm:w-fit">
              {(
                [
                  { t: 'boleto', rotulo: 'Boleto', icon: Barcode },
                  { t: 'pix', rotulo: 'Pix copia e cola', icon: QrCode },
                ] as const
              ).map(({ t, rotulo, icon: Icon }) => (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={tipo === t}
                  onClick={() => {
                    setTipo(t)
                    setResultado(null)
                  }}
                  className={cn('flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-medium text-muted-foreground transition', tipo === t && 'bg-background text-foreground shadow-sm')}
                >
                  <Icon className="size-4" aria-hidden />
                  <span className="sm:hidden">{t === 'pix' ? 'Pix' : rotulo}</span>
                  <span className="hidden sm:inline">{rotulo}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="conteudo" className="text-sm font-medium">
                  {tipo === 'boleto' ? 'Linha digitável ou código de barras' : 'Código Pix copia e cola'}
                </label>
                <div className="flex gap-1">
                  <button type="button" onClick={colar} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10">
                    <ClipboardPaste className="size-3.5" aria-hidden /> Colar
                  </button>
                  {conteudo && (
                    <button type="button" onClick={limpar} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium text-muted-foreground hover:bg-muted">
                      <RotateCcw className="size-3.5" aria-hidden /> Limpar
                    </button>
                  )}
                </div>
              </div>
              <div className="relative">
                <textarea
                  id="conteudo"
                  value={conteudo}
                  onChange={(e) => setConteudo(e.target.value)}
                  rows={tipo === 'boleto' ? 3 : 5}
                  spellCheck={false}
                  className={cn(campo, 'resize-none py-4 font-mono text-[15px] leading-relaxed tracking-wide')}
                  placeholder={tipo === 'boleto' ? '34191.79001 01043.510047 91020.150008 8 12340000315080' : '00020126580014br.gov.bcb.pix…6304ABCD'}
                />
                {analisando && (
                  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
                    <div className="scan-linha absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-primary/25 to-transparent" />
                  </div>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="fornecedor" className="text-sm font-medium">
                  Para qual fornecedor é?
                </label>
                <select id="fornecedor" value={fornecedorId} onChange={(e) => setFornecedorId(e.target.value)} className={cn(campo, 'h-12')}>
                  <option value="">Selecione o fornecedor…</option>
                  {fornecedores.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.nomeFantasia}
                    </option>
                  ))}
                </select>
              </div>
              {tipo === 'boleto' && (
                <div className="flex flex-col gap-2">
                  <label htmlFor="cnpj" className="text-sm font-medium">
                    CNPJ do beneficiário <span className="font-normal text-muted-foreground">(impresso no boleto)</span>
                  </label>
                  <input id="cnpj" value={cnpjBeneficiario} onChange={(e) => setCnpjBeneficiario(e.target.value)} placeholder="00.000.000/0000-00" className={cn(campo, 'h-12 font-mono')} />
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={analisando || !conteudo.trim()}
              className="inline-flex h-13 items-center justify-center gap-2 rounded-full bg-primary px-8 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition hover:bg-primary/90 disabled:opacity-50 disabled:shadow-none sm:w-fit"
            >
              {analisando ? <Loader2 className="size-5 animate-spin" /> : <ScanSearch className="size-5" />}
              {analisando ? 'Analisando…' : 'Analisar antes de pagar'}
            </button>

            {analisando && (
              <ol className="grid gap-2 rounded-2xl bg-muted/60 p-4" aria-live="polite">
                {ETAPAS[tipo].map((passo, i) => (
                  <li key={passo} className={cn('flex items-center gap-3 text-sm transition', i > etapa && 'opacity-40')}>
                    <span className={cn('grid size-6 place-items-center rounded-full', i < etapa ? 'bg-primary text-primary-foreground' : i === etapa ? 'bg-primary/15 text-primary' : 'bg-muted-foreground/15')}>
                      {i < etapa ? <Check className="size-3.5" /> : i === etapa ? <Loader2 className="size-3.5 animate-spin" /> : null}
                    </span>
                    {passo}
                  </li>
                ))}
              </ol>
            )}
          </form>
        </section>

        {/* cenários */}
        <aside className="card-interativo rounded-[28px] border bg-background p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-semibold">
            <Sparkles className="size-4 text-primary" aria-hidden /> Experimente um cenário
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Casos fictícios que preenchem o formulário.</p>
          <div className="mt-5 flex flex-col gap-2.5">
            {exemplos.map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => usarExemplo(ex)}
                className="card-interativo group flex items-center gap-3 rounded-2xl border bg-background p-3.5 text-left"
              >
                <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl', ex.entrada.tipo === 'pix' ? 'bg-sky-500/10 text-sky-600' : 'bg-primary/10 text-primary')}>
                  {ex.entrada.tipo === 'pix' ? <QrCode className="size-5" aria-hidden /> : <Barcode className="size-5" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">{ex.titulo}</span>
                  <span className="block truncate text-xs text-muted-foreground">{ex.descricao}</span>
                </span>
                <NivelBadge nivel={ex.esperado} />
              </button>
            ))}
          </div>
        </aside>
      </div>

      <section id="resultado" aria-live="polite" className="scroll-mt-24">
        {resultado && <ResultadoAnalise analise={resultado} onDecidir={decidir} decidindo={decidindo} />}
      </section>
    </div>
  )
}
