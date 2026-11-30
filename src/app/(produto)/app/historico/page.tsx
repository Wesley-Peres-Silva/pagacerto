'use client'

import { useEffect, useMemo, useState } from 'react'
import { Ban, Barcode, CheckCheck, Clock3, QrCode, RotateCcw, Search } from 'lucide-react'
import { Avatar } from '@/components/painel/avatar'
import { ResultadoAnalise } from '@/components/resultado-analise'
import { NivelBadge } from '@/components/risco'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { api } from '@/lib/api/cliente'
import type { Analise, Decisao, NivelRisco } from '@/lib/api/tipos'
import { formatarData, formatarMoeda } from '@/lib/formatar'
import { cn } from '@/lib/utils'

type Filtro = NivelRisco | 'todos' | 'pendente'

const DECISAO: Record<Decisao, { rotulo: string; icon: typeof Ban; cls: string }> = {
  pendente: { rotulo: 'Pendente', icon: Clock3, cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400' },
  pago: { rotulo: 'Pago', icon: CheckCheck, cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' },
  bloqueado: { rotulo: 'Bloqueado', icon: Ban, cls: 'bg-red-500/10 text-red-700 dark:text-red-400' },
}

function rotuloDia(iso: string): string {
  const d = new Date(iso)
  const hoje = new Date()
  const diff = Math.round((new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86_400_000)
  if (diff === 0) return 'Hoje'
  if (diff === 1) return 'Ontem'
  return d.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })
}

const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export default function HistoricoPage() {
  const [analises, setAnalises] = useState<Analise[] | null>(null)
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busca, setBusca] = useState('')
  const [aberta, setAberta] = useState<Analise | null>(null)

  const carregar = () => api.listarAnalises().then((lista) => {
    setAnalises(lista)
    return lista
  })

  useEffect(() => {
    // vindo do painel ("Revisar"): abre a análise direto
    carregar().then((lista) => {
      const id = new URLSearchParams(window.location.search).get('abrir')
      const alvo = id && lista.find((a) => a.id === id)
      if (alvo) setAberta(alvo)
    })
  }, [])

  const todas = useMemo(() => analises ?? [], [analises])
  const contagem = useMemo(
    () => ({
      todos: todas.length,
      pendente: todas.filter((a) => a.decisao === 'pendente').length,
      alto: todas.filter((a) => a.resultado.nivel === 'alto').length,
      medio: todas.filter((a) => a.resultado.nivel === 'medio').length,
      baixo: todas.filter((a) => a.resultado.nivel === 'baixo').length,
    }),
    [todas],
  )

  const grupos = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    const lista = todas.filter((a) => {
      if (filtro === 'pendente' && a.decisao !== 'pendente') return false
      if (filtro !== 'todos' && filtro !== 'pendente' && a.resultado.nivel !== filtro) return false
      if (!termo) return true
      return [a.fornecedorNome, a.resultado.resumo, String(a.resultado.dados.valor ?? '')].some((t) => t?.toLowerCase().includes(termo))
    })
    const mapa = new Map<string, Analise[]>()
    for (const a of lista) {
      const k = rotuloDia(a.criadaEm)
      mapa.set(k, [...(mapa.get(k) ?? []), a])
    }
    return [...mapa.entries()]
  }, [todas, filtro, busca])

  const bloqueado = todas.filter((a) => a.decisao === 'bloqueado').reduce((s, a) => s + (a.resultado.dados.valor ?? 0), 0)

  async function decidir(d: Decisao) {
    if (!aberta) return
    setAberta(await api.decidir(aberta.id, d))
    carregar()
  }

  async function restaurar() {
    if (!window.confirm('Apagar suas análises e carregar os dados de demonstração?')) return
    await api.restaurarDemo()
    carregar()
  }

  const FILTROS: Array<{ v: Filtro; rotulo: string; ponto?: string }> = [
    { v: 'todos', rotulo: 'Todas' },
    { v: 'pendente', rotulo: 'Pendentes', ponto: 'bg-amber-500' },
    { v: 'alto', rotulo: 'Risco alto', ponto: 'bg-red-500' },
    { v: 'medio', rotulo: 'Risco médio', ponto: 'bg-amber-400' },
    { v: 'baixo', rotulo: 'Risco baixo', ponto: 'bg-emerald-500' },
  ]

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Trilha de auditoria</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">Histórico</h1>
          <p className="mt-2 text-muted-foreground">Cada análise com o parecer, o motivo e a decisão tomada.</p>
        </div>
        <button type="button" onClick={restaurar} className="inline-flex h-10 items-center gap-2 rounded-full border bg-background px-4 text-sm font-medium hover:bg-muted">
          <RotateCcw className="size-4" aria-hidden /> Restaurar demonstração
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { r: 'Análises registradas', v: String(contagem.todos), cls: '' },
          { r: 'Aguardando decisão', v: String(contagem.pendente), cls: 'text-amber-600 dark:text-amber-400' },
          { r: 'Valor bloqueado', v: formatarMoeda(bloqueado), cls: 'text-red-600 dark:text-red-400' },
        ].map((x) => (
          <div key={x.r} className="card-interativo rounded-3xl border bg-background p-5">
            <p className="text-sm text-muted-foreground">{x.r}</p>
            <p className={cn('mt-2 text-2xl font-semibold tracking-tight tabular-nums', x.cls)}>{x.v}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Filtrar">
          {FILTROS.map((f) => (
            <button
              key={f.v}
              type="button"
              aria-pressed={filtro === f.v}
              onClick={() => setFiltro(f.v)}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border bg-background px-3.5 py-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground',
                filtro === f.v && 'border-foreground bg-foreground text-background hover:text-background',
              )}
            >
              {f.ponto && <span className={cn('size-2 rounded-full', f.ponto)} />}
              {f.rotulo}
              <span className={cn('rounded-full bg-muted px-1.5 text-xs tabular-nums text-muted-foreground', filtro === f.v && 'bg-background/20 text-background')}>{contagem[f.v]}</span>
            </button>
          ))}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Buscar</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar fornecedor ou valor…"
            className="h-10 w-full rounded-full border bg-background pr-4 pl-10 text-sm outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
          />
        </label>
      </div>

      {analises && grupos.length === 0 ? (
        <div className="rounded-3xl border border-dashed bg-background p-12 text-center text-sm text-muted-foreground">Nenhuma análise encontrada com esses filtros.</div>
      ) : (
        <div className="flex flex-col gap-6">
          {grupos.map(([dia, lista]) => (
            <section key={dia}>
              <h2 className="mb-2 px-1 text-xs font-semibold tracking-wider text-muted-foreground uppercase first-letter:uppercase">{dia}</h2>
              <ul className="card-interativo card-sem-elevar overflow-hidden rounded-3xl border bg-background">
                {lista.map((a) => {
                  const motivo = a.resultado.checagens.find((c) => c.status === 'critico') ?? a.resultado.checagens.find((c) => c.status === 'atencao')
                  const dec = DECISAO[a.decisao]
                  return (
                    <li key={a.id} className="border-b last:border-0">
                      <button
                        type="button"
                        onClick={() => setAberta(a)}
                        className={cn(
                          'grid w-full grid-cols-[auto_1fr_auto] items-center gap-4 border-l-[3px] border-l-transparent px-4 py-4 text-left transition hover:bg-muted/50 sm:px-5',
                          a.resultado.nivel === 'alto' && 'border-l-red-500',
                          a.resultado.nivel === 'medio' && 'border-l-amber-500',
                        )}
                      >
                        <Avatar nome={a.fornecedorNome ?? '?'} />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium">{a.fornecedorNome ?? 'Sem fornecedor'}</span>
                            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                              {a.entrada.tipo === 'pix' ? <QrCode className="size-3.5" aria-hidden /> : <Barcode className="size-3.5" aria-hidden />}
                              {a.entrada.tipo === 'pix' ? 'Pix' : 'Boleto'} · {hora(a.criadaEm)}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-sm text-muted-foreground">{motivo?.titulo ?? 'Nenhum sinal de fraude'}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <span className="font-semibold tabular-nums">{formatarMoeda(a.resultado.dados.valor)}</span>
                          <span className="flex items-center gap-1.5">
                            <span className="hidden sm:inline">
                              <NivelBadge nivel={a.resultado.nivel} />
                            </span>
                            <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold', dec.cls)}>
                              <dec.icon className="size-3" aria-hidden />
                              {dec.rotulo}
                            </span>
                          </span>
                        </div>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          ))}
        </div>
      )}

      <Dialog open={!!aberta} onOpenChange={(o) => !o && setAberta(null)}>
        <DialogContent className="max-h-[92svh] overflow-y-auto rounded-[28px] bg-muted p-4 sm:max-w-5xl sm:p-6">
          <DialogTitle className="sr-only">Análise de {aberta ? formatarData(aberta.criadaEm) : ''}</DialogTitle>
          {aberta && <ResultadoAnalise analise={aberta} onDecidir={decidir} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}
