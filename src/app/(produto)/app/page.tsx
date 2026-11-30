'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState } from 'react'
import { ArrowDownRight, ArrowRight, ArrowUpRight, Ban, ScanSearch, ShieldAlert, ShieldCheck, Sparkles, Wallet } from 'lucide-react'
import { useUsuario } from '@/components/auth-guard'
import { Avatar } from '@/components/painel/avatar'
import { BarrasRisco, COR_RISCO, Rosca, Sparkline } from '@/components/painel/graficos'
import { NivelBadge } from '@/components/risco'
import { api } from '@/lib/api/cliente'
import type { Analise, Fornecedor } from '@/lib/api/tipos'
import { formatarDataHora, formatarMoeda } from '@/lib/formatar'
import { contar, noPeriodo, serieDiaria, somaValor, variacao } from '@/lib/painel/metricas'
import { cn } from '@/lib/utils'

const moedaCurta = (v: number) =>
  v >= 1_000_000
    ? `R$ ${(v / 1_000_000).toFixed(1).replace('.', ',')} mi`
    : v >= 100_000
      ? `R$ ${Math.round(v / 1000)} mil`
      : v >= 10_000
        ? `R$ ${(v / 1000).toFixed(1).replace('.', ',')} mil`
        : formatarMoeda(v)

function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

function Delta({ valor, inverso }: { valor: number | null; inverso?: boolean }) {
  if (valor == null || !Number.isFinite(valor)) return <span className="rounded-full bg-muted px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-muted-foreground">novo</span>
  const sobe = valor >= 0
  const bom = inverso ? !sobe : sobe
  return (
    <span className={cn('inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-semibold', bom ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/10 text-red-700 dark:text-red-400')}>
      {sobe ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
      {Math.abs(valor).toFixed(0)}%
    </span>
  )
}

function Kpi({ titulo, valor, delta, inverso, serie, cor, icon: Icon }: { titulo: string; valor: string; delta: number | null; inverso?: boolean; serie: number[]; cor: string; icon: typeof Wallet }) {
  return (
    <div className="card-interativo min-w-0 rounded-3xl border bg-background p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{titulo}</p>
        <span className="grid size-8 place-items-center rounded-lg" style={{ background: `color-mix(in oklch, ${cor} 12%, transparent)`, color: cor }}>
          <Icon className="size-4" aria-hidden />
        </span>
      </div>
      <p className="mt-3 truncate text-xl font-semibold tracking-tight tabular-nums sm:text-2xl">{valor}</p>
      <div className="mt-1 flex items-center gap-2 whitespace-nowrap">
        <Delta valor={delta} inverso={inverso} />
        <span className="hidden truncate text-xs text-muted-foreground sm:inline">vs. 30 dias anteriores</span>
      </div>
      <Sparkline valores={serie} cor={cor} className="mt-3" />
    </div>
  )
}

function Bloco({ titulo, descricao, acao, children, className }: { titulo: string; descricao?: string; acao?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('card-interativo rounded-3xl border bg-background p-5 sm:p-6', className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold tracking-tight">{titulo}</h2>
          {descricao && <p className="mt-0.5 text-sm text-muted-foreground">{descricao}</p>}
        </div>
        {acao}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

export default function PainelPage() {
  const usuario = useUsuario()
  const [analises, setAnalises] = useState<Analise[] | null>(null)
  const [fornecedores, setFornecedores] = useState<Fornecedor[]>([])

  const carregar = () => {
    api.listarAnalises().then(setAnalises)
    api.listarFornecedores().then(setFornecedores)
  }
  useEffect(carregar, [])

  const m = useMemo(() => {
    const todas = analises ?? []
    const atual = noPeriodo(todas, 30)
    const anterior = noPeriodo(todas, 30, 30)
    const serie = serieDiaria(todas, 30)
    const bloqueadas = atual.filter((a) => a.decisao === 'bloqueado')
    const bloqueadasAnt = anterior.filter((a) => a.decisao === 'bloqueado')
    const pendentes = todas.filter((a) => a.decisao === 'pendente').sort((a, b) => b.resultado.pontuacao - a.resultado.pontuacao)
    const porForn = new Map<string, { nome: string; valor: number; qtd: number; alertas: number }>()
    for (const a of atual) {
      const nome = a.fornecedorNome ?? 'Sem fornecedor'
      const x = porForn.get(nome) ?? { nome, valor: 0, qtd: 0, alertas: 0 }
      x.valor += a.resultado.dados.valor ?? 0
      x.qtd++
      if (a.resultado.nivel !== 'baixo') x.alertas++
      porForn.set(nome, x)
    }
    // série semanal acumulada para os minigráficos
    const semanas = (fn: (d: (typeof serie)[number]) => number) => {
      const out: number[] = []
      for (let i = 0; i < serie.length; i += 3) out.push(serie.slice(i, i + 3).reduce((a, d) => a + fn(d), 0))
      return out
    }
    return {
      todas,
      atual,
      serie,
      protegido: somaValor(bloqueadas),
      protegidoDelta: variacao(somaValor(bloqueadas), somaValor(bloqueadasAnt)),
      conferido: somaValor(atual),
      conferidoDelta: variacao(somaValor(atual), somaValor(anterior)),
      qtd: atual.length,
      qtdDelta: variacao(atual.length, anterior.length),
      altos: contar(atual, 'alto'),
      altosDelta: variacao(contar(atual, 'alto'), contar(anterior, 'alto')),
      pendentes,
      top: [...porForn.values()].sort((a, b) => b.valor - a.valor).slice(0, 5),
      distribuicao: { baixo: contar(atual, 'baixo'), medio: contar(atual, 'medio'), alto: contar(atual, 'alto') },
      sparkValor: semanas((d) => d.valor),
      sparkQtd: semanas((d) => d.baixo + d.medio + d.alto),
      sparkAlto: semanas((d) => d.alto),
      bloqueadas: bloqueadas.length,
    }
  }, [analises])

  const primeiroNome = usuario.nome.split(' ')[0]
  const taxaSegura = m.qtd ? Math.round((m.distribuicao.baixo / m.qtd) * 100) : 0

  async function carregarExemplos() {
    await api.restaurarDemo()
    carregar()
  }

  return (
    <div className="flex flex-col gap-6">
      {/* destaque */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#04382b] p-6 text-white sm:p-8">
        <div aria-hidden className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-emerald-400/25 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full bg-teal-300/10 blur-3xl" />
        <div className="relative grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <div>
            <p className="text-sm text-emerald-200/80">
              {saudacao()}, {primeiroNome} 👋
            </p>
            <h1 className="mt-2 text-sm font-medium text-white/70">Dinheiro protegido nos últimos 30 dias</h1>
            <p className="mt-1 text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{formatarMoeda(m.protegido)}</p>
            <p className="mt-3 max-w-lg text-white/70">
              {m.bloqueadas ? (
                <>
                  O PagaCerto barrou <strong className="text-white">{m.bloqueadas} pagamentos suspeitos</strong> antes de saírem do caixa.
                </>
              ) : (
                'Nenhum pagamento suspeito barrado no período — siga conferindo antes de pagar.'
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/app/analisar" className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#04382b] transition hover:bg-emerald-50">
                <ScanSearch className="size-4" aria-hidden /> Analisar pagamento
              </Link>
              {m.pendentes.length > 0 && (
                <a href="#atencao" className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-semibold hover:bg-white/10">
                  {m.pendentes.length} aguardando decisão <ArrowRight className="size-4" aria-hidden />
                </a>
              )}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            {[
              { r: 'Conferido', v: moedaCurta(m.conferido) },
              { r: 'Análises', v: String(m.qtd) },
              { r: 'Sem risco', v: `${taxaSegura}%` },
            ].map((x) => (
              <div key={x.r} className="min-w-0 rounded-2xl bg-white/8 p-3 ring-1 ring-white/10 backdrop-blur sm:p-4">
                <p className="text-xs text-white/60">{x.r}</p>
                <p className="mt-1 text-base font-semibold whitespace-nowrap tabular-nums sm:text-lg">{x.v}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {analises && m.todas.length === 0 ? (
        <section className="rounded-3xl border border-dashed bg-background p-10 text-center">
          <Sparkles className="mx-auto size-8 text-primary" aria-hidden />
          <h2 className="mt-3 text-lg font-semibold">Seu painel ganha vida a cada análise</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">Analise seu primeiro boleto ou Pix — ou carregue 30 dias de dados de exemplo para ver o painel completo.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/app/analisar" className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">
              <ScanSearch className="size-4" aria-hidden /> Primeira análise
            </Link>
            <button type="button" onClick={carregarExemplos} className="inline-flex h-10 items-center rounded-full border px-5 text-sm font-semibold hover:bg-muted">
              Carregar dados de exemplo
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* indicadores */}
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Kpi titulo="Valor conferido" valor={moedaCurta(m.conferido)} delta={m.conferidoDelta} serie={m.sparkValor} cor="var(--primary)" icon={Wallet} />
            <Kpi titulo="Pagamentos analisados" valor={String(m.qtd)} delta={m.qtdDelta} serie={m.sparkQtd} cor="#0ea5e9" icon={ScanSearch} />
            <Kpi titulo="Alertas de risco alto" valor={String(m.altos)} delta={m.altosDelta} inverso serie={m.sparkAlto} cor={COR_RISCO.alto} icon={ShieldAlert} />
            <Kpi titulo="Valor bloqueado" valor={moedaCurta(m.protegido)} delta={m.protegidoDelta} serie={m.sparkAlto} cor="#8b5cf6" icon={Ban} />
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
            <Bloco
              titulo="Análises dos últimos 30 dias"
              descricao="Passe o mouse nas barras para ver o detalhe do dia."
              acao={
                <div className="hidden gap-3 text-xs text-muted-foreground sm:flex">
                  {(['baixo', 'medio', 'alto'] as const).map((n) => (
                    <span key={n} className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full" style={{ background: COR_RISCO[n] }} />
                      {n === 'baixo' ? 'Baixo' : n === 'medio' ? 'Médio' : 'Alto'}
                    </span>
                  ))}
                </div>
              }
            >
              <BarrasRisco serie={m.serie} />
            </Bloco>

            <Bloco titulo="Distribuição de risco" descricao={`${m.qtd} análises no período`}>
              <Rosca
                legenda="Distribuição das análises por nível de risco"
                fatias={(['baixo', 'medio', 'alto'] as const).map((n) => ({ valor: m.distribuicao[n], cor: COR_RISCO[n] }))}
                centro={
                  <div>
                    <p className="text-3xl font-semibold tabular-nums">{taxaSegura}%</p>
                    <p className="text-xs text-muted-foreground">sem risco</p>
                  </div>
                }
              />
              <div className="mt-6 grid grid-cols-3 gap-2 text-center">
                {(['baixo', 'medio', 'alto'] as const).map((n) => (
                  <div key={n} className="rounded-xl bg-muted/60 p-2.5">
                    <p className="text-lg font-semibold tabular-nums">{m.distribuicao[n]}</p>
                    <p className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
                      <span className="size-1.5 rounded-full" style={{ background: COR_RISCO[n] }} />
                      {n === 'baixo' ? 'Baixo' : n === 'medio' ? 'Médio' : 'Alto'}
                    </p>
                  </div>
                ))}
              </div>
            </Bloco>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
            <Bloco
              titulo="Precisa da sua atenção"
              descricao="Pagamentos analisados que ainda aguardam decisão."
              acao={
                <Link href="/app/historico" className="text-sm font-medium text-primary hover:underline">
                  Ver histórico
                </Link>
              }
              className="scroll-mt-24"
            >
              <div id="atencao" />
              {m.pendentes.length === 0 ? (
                <div className="flex items-center gap-3 rounded-2xl bg-emerald-500/8 p-4 text-sm">
                  <ShieldCheck className="size-5 text-emerald-600" aria-hidden />
                  Tudo em dia — nenhum pagamento aguardando decisão.
                </div>
              ) : (
                <ul className="flex flex-col gap-3">
                  {m.pendentes.slice(0, 4).map((a) => {
                    const motivo = a.resultado.checagens.find((c) => c.status === 'critico') ?? a.resultado.checagens.find((c) => c.status === 'atencao')
                    return (
                      <li key={a.id} className="flex flex-wrap items-center gap-4 rounded-2xl border p-4 transition hover:border-primary/40 hover:bg-muted/40">
                        <Avatar nome={a.fornecedorNome ?? '?'} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium">{a.fornecedorNome ?? 'Sem fornecedor'}</p>
                            <NivelBadge nivel={a.resultado.nivel} />
                          </div>
                          <p className="mt-0.5 truncate text-sm text-muted-foreground">{motivo?.titulo ?? a.resultado.resumo}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold tabular-nums">{formatarMoeda(a.resultado.dados.valor)}</p>
                          <p className="text-xs text-muted-foreground">{formatarDataHora(a.criadaEm)}</p>
                        </div>
                        <Link href={`/app/historico?abrir=${a.id}`} className="inline-flex h-9 items-center rounded-full bg-foreground px-4 text-sm font-semibold text-background hover:opacity-90">
                          Revisar
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </Bloco>

            <Bloco titulo="Maiores fornecedores" descricao="Por valor conferido em 30 dias.">
              <ul className="flex flex-col gap-4">
                {m.top.map((f) => {
                  const pct = m.top[0]?.valor ? (f.valor / m.top[0].valor) * 100 : 0
                  return (
                    <li key={f.nome} className="flex items-center gap-3">
                      <Avatar nome={f.nome} className="size-9 rounded-lg text-xs" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="truncate font-medium">{f.nome}</span>
                          <span className="tabular-nums text-muted-foreground">{moedaCurta(f.valor)}</span>
                        </div>
                        <div className="mt-1.5 h-1.5 rounded-full bg-muted">
                          <div className="h-1.5 rounded-full bg-primary" style={{ width: `${pct}%` }} />
                        </div>
                        <p className="mt-1 text-xs text-muted-foreground">
                          {f.qtd} análises{f.alertas ? ` · ${f.alertas} com alerta` : ''}
                        </p>
                      </div>
                    </li>
                  )
                })}
                {fornecedores.length > 0 && (
                  <Link href="/app/fornecedores" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">
                    Ver os {fornecedores.length} fornecedores <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                )}
              </ul>
            </Bloco>
          </div>
        </>
      )}
    </div>
  )
}
