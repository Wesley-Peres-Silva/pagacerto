'use client'

import { Ban, CheckCheck, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import { Medidor } from '@/components/painel/graficos'
import type { Analise, Decisao, NivelRisco } from '@/lib/api/tipos'
import { formatarData, formatarDataHora, formatarMoeda } from '@/lib/formatar'
import { cn } from '@/lib/utils'
import { IconeStatus } from './risco'

const VEREDITO: Record<NivelRisco, { titulo: string; icon: typeof ShieldCheck; fundo: string; cor: string }> = {
  alto: { titulo: 'Não pague antes de confirmar', icon: ShieldAlert, fundo: 'from-red-600 to-rose-700', cor: '#fecaca' },
  medio: { titulo: 'Confirme com o fornecedor', icon: ShieldQuestion, fundo: 'from-amber-500 to-orange-600', cor: '#fef3c7' },
  baixo: { titulo: 'Pode pagar com tranquilidade', icon: ShieldCheck, fundo: 'from-emerald-600 to-teal-700', cor: '#d1fae5' },
}

const ORDEM = { critico: 0, atencao: 1, info: 2, ok: 3 } as const
const BORDA = { critico: 'border-red-200 bg-red-50/60 dark:border-red-500/30 dark:bg-red-500/5', atencao: 'border-amber-200 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/5', info: 'border-sky-200 bg-sky-50/50 dark:border-sky-500/30 dark:bg-sky-500/5', ok: 'bg-background' } as const

const ROTULO_DECISAO: Record<Decisao, string> = { pendente: 'Aguardando decisão', pago: 'Marcado como pago', bloqueado: 'Pagamento bloqueado' }

export function ResultadoAnalise({ analise, onDecidir, decidindo }: { analise: Analise; onDecidir?: (d: Decisao) => void; decidindo?: boolean }) {
  const { resultado: r } = analise
  const v = VEREDITO[r.nivel]
  const checagens = [...r.checagens].sort((a, b) => ORDEM[a.status] - ORDEM[b.status])
  const problemas = checagens.filter((c) => c.status === 'critico' || c.status === 'atencao').length
  const dados = [
    ['Valor', formatarMoeda(r.dados.valor)],
    r.dados.vencimento !== undefined && ['Vencimento', r.dados.vencimento ? formatarData(r.dados.vencimento) : 'Sem vencimento'],
    r.dados.banco && ['Banco emissor', `${r.dados.banco.codigo} · ${r.dados.banco.nome}`],
    r.dados.recebedor && ['Recebedor', r.dados.recebedor],
    r.dados.chavePix && ['Chave Pix', r.dados.chavePix],
    analise.fornecedorNome && ['Fornecedor esperado', analise.fornecedorNome],
    ['Analisado em', formatarDataHora(analise.criadaEm)],
  ].filter(Boolean) as [string, string][]

  return (
    <div className="flex flex-col gap-5">
      {/* veredito */}
      <div className={cn('relative overflow-hidden rounded-[28px] bg-gradient-to-br p-6 text-white sm:p-8', v.fundo)}>
        <div aria-hidden className="pointer-events-none absolute -top-20 -right-10 size-72 rounded-full bg-white/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-6">
          <div className="flex max-w-2xl gap-4">
            <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white/20 ring-1 ring-white/30">
              <v.icon className="size-7" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-medium" style={{ color: v.cor }}>
                Risco {r.nivel === 'medio' ? 'médio' : r.nivel} · {problemas ? `${problemas} ponto${problemas > 1 ? 's' : ''} de atenção` : 'nenhum ponto de atenção'}
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">{v.titulo}</h2>
              <p className="mt-2 text-white/85">
                {problemas
                  ? checagens
                      .filter((c) => c.status === 'critico' || c.status === 'atencao')
                      .map((c) => c.titulo)
                      .join(' · ')
                  : 'Todas as checagens conferem com o cadastro e o histórico do fornecedor.'}
              </p>
            </div>
          </div>
          <div className="text-white">
            <Medidor valor={r.pontuacao} cor="#ffffff" />
          </div>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
        <section className="card-interativo rounded-3xl border bg-background p-5 sm:p-6">
          <h3 className="font-semibold">O que foi verificado</h3>
          <ul className="mt-4 grid gap-3 md:grid-cols-2" aria-label="Checagens">
            {checagens.map((c) => (
              <li key={c.id} className={cn('flex gap-3 rounded-2xl border p-4', BORDA[c.status])}>
                <IconeStatus status={c.status} />
                <div>
                  <p className="text-sm font-semibold">{c.titulo}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{c.detalhe}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <aside className="flex flex-col gap-5">
          <section className="card-interativo rounded-3xl border bg-background p-5">
            <h3 className="font-semibold">Dados do documento</h3>
            <dl className="mt-3 text-sm">
              {dados.map(([k, val]) => (
                <div key={k} className="flex justify-between gap-3 border-b border-dashed py-2.5 last:border-0">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right font-medium">{val}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="card-interativo rounded-3xl border bg-background p-5">
            <h3 className="font-semibold">Decisão</h3>
            {analise.decisao === 'pendente' && onDecidir ? (
              <div className="mt-4 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={decidindo}
                  onClick={() => onDecidir('bloqueado')}
                  className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition disabled:opacity-50', r.nivel === 'baixo' ? 'border hover:bg-muted' : 'bg-red-600 text-white hover:bg-red-700')}
                >
                  <Ban className="size-4" aria-hidden /> Bloquear pagamento
                </button>
                <button
                  type="button"
                  disabled={decidindo}
                  onClick={() => onDecidir('pago')}
                  className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full text-sm font-semibold transition disabled:opacity-50', r.nivel === 'baixo' ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'border hover:bg-muted')}
                >
                  <CheckCheck className="size-4" aria-hidden /> Marcar como pago
                </button>
                <p className="mt-1 text-xs text-muted-foreground">O PagaCerto não faz o pagamento — a decisão e o pagamento são seus.</p>
              </div>
            ) : (
              <p
                className={cn(
                  'mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold',
                  analise.decisao === 'bloqueado' ? 'bg-red-500/10 text-red-700 dark:text-red-400' : analise.decisao === 'pago' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-muted text-muted-foreground',
                )}
              >
                {analise.decisao === 'bloqueado' ? <Ban className="size-4" /> : <CheckCheck className="size-4" />}
                {ROTULO_DECISAO[analise.decisao]}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}
