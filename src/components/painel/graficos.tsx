'use client'

import { useId, useState } from 'react'
import type { PontoDia } from '@/lib/painel/metricas'
import { formatarData, formatarMoeda } from '@/lib/formatar'
import { cn } from '@/lib/utils'

export const COR_RISCO = { baixo: '#10b981', medio: '#f59e0b', alto: '#ef4444' } as const

// ─── minigráfico de linha ─────────────────────────────────────────────────────

export function Sparkline({ valores, cor = 'var(--primary)', className }: { valores: number[]; cor?: string; className?: string }) {
  const id = useId().replace(/:/g, '')
  if (valores.length < 2) return <div className={className} />
  // escala pelos próprios dados (com folga), para variações pequenas aparecerem
  const maxV = Math.max(...valores)
  const minV = Math.min(...valores)
  const folga = (maxV - minV || maxV || 1) * 0.25
  const max = maxV + folga
  const min = Math.max(0, minV - folga)
  const pts = valores.map((v, i) => [(i / (valores.length - 1)) * 100, 28 - ((v - min) / (max - min || 1)) * 24])
  const linha = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ')
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={cn('h-10 w-full overflow-visible', className)} aria-hidden>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={cor} stopOpacity="0.28" />
          <stop offset="1" stopColor={cor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${linha} L100,30 L0,30 Z`} fill={`url(#g${id})`} />
      <path d={linha} fill="none" stroke={cor} strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}

// ─── barras empilhadas por dia ────────────────────────────────────────────────

export function BarrasRisco({ serie }: { serie: PontoDia[] }) {
  const [foco, setFoco] = useState<number | null>(null)
  const max = Math.max(1, ...serie.map((p) => p.baixo + p.medio + p.alto))
  const p = foco != null ? serie[foco] : null

  return (
    <div className="relative">
      <div className="flex h-56 items-end gap-[3px] sm:gap-1.5" role="img" aria-label="Análises por dia nos últimos 30 dias, por nível de risco">
        {serie.map((d, i) => {
          const total = d.baixo + d.medio + d.alto
          return (
            <button
              key={d.dia}
              type="button"
              onMouseEnter={() => setFoco(i)}
              onMouseLeave={() => setFoco(null)}
              onFocus={() => setFoco(i)}
              onBlur={() => setFoco(null)}
              aria-label={`${formatarData(d.dia)}: ${total} análises`}
              className="group flex h-full flex-1 flex-col justify-end"
            >
              <span
                className={cn('flex w-full flex-col-reverse overflow-hidden rounded-md bg-muted transition-opacity', foco != null && foco !== i && 'opacity-40')}
                style={{ height: `${Math.max(total ? (total / max) * 100 : 3, 3)}%` }}
              >
                {(['baixo', 'medio', 'alto'] as const).map((n) =>
                  d[n] ? <span key={n} style={{ height: `${(d[n] / total) * 100}%`, background: COR_RISCO[n] }} /> : null,
                )}
              </span>
            </button>
          )
        })}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>{formatarData(serie[0]?.dia)}</span>
        <span>Hoje</span>
      </div>
      {p && foco != null && (
        <div
          className="pointer-events-none absolute -top-2 z-10 w-44 -translate-x-1/2 -translate-y-full rounded-xl border bg-background p-3 text-xs shadow-lg"
          style={{ left: `${((foco + 0.5) / serie.length) * 100}%` }}
        >
          <p className="font-semibold">{formatarData(p.dia)}</p>
          <p className="mt-1 text-muted-foreground">{formatarMoeda(p.valor)} conferidos</p>
          <div className="mt-2 grid gap-1">
            {(['baixo', 'medio', 'alto'] as const).map((n) => (
              <span key={n} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <span className="size-2 rounded-full" style={{ background: COR_RISCO[n] }} />
                  {n === 'baixo' ? 'Baixo' : n === 'medio' ? 'Médio' : 'Alto'}
                </span>
                <strong className="tabular-nums">{p[n]}</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── rosca ────────────────────────────────────────────────────────────────────

export function Rosca({ fatias, centro, legenda }: { fatias: { valor: number; cor: string }[]; centro: React.ReactNode; legenda?: string }) {
  const total = fatias.reduce((a, f) => a + f.valor, 0) || 1
  const r = 42
  const c = 2 * Math.PI * r
  const comprimentos = fatias.map((f) => (f.valor / total) * c)
  const inicios = comprimentos.map((_, i) => comprimentos.slice(0, i).reduce((a, b) => a + b, 0))
  return (
    <div className="relative mx-auto size-44">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90" role="img" aria-label={legenda}>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="11" />
        {fatias.map((f, i) =>
          f.valor ? (
            <circle
              key={i}
              cx="50"
              cy="50"
              r={r}
              fill="none"
              stroke={f.cor}
              strokeWidth="11"
              strokeDasharray={`${Math.max(comprimentos[i] - 1.5, 0)} ${c}`}
              strokeDashoffset={-inicios[i]}
              strokeLinecap="round"
            />
          ) : null,
        )}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{centro}</div>
    </div>
  )
}

// ─── medidor (pontuação de risco) ─────────────────────────────────────────────

export function Medidor({ valor, cor }: { valor: number; cor: string }) {
  const r = 40
  const meia = Math.PI * r
  return (
    <div className="relative w-40">
      <svg viewBox="0 0 100 56" className="w-full" role="img" aria-label={`Pontuação de risco ${valor} de 100`}>
        <path d="M10,50 A40,40 0 0 1 90,50" fill="none" stroke="currentColor" strokeOpacity="0.15" strokeWidth="9" strokeLinecap="round" />
        <path
          d="M10,50 A40,40 0 0 1 90,50"
          fill="none"
          stroke={cor}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${(Math.max(valor, 2) / 100) * meia} ${meia}`}
          className="transition-[stroke-dasharray] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center">
        <span className="text-3xl font-semibold tabular-nums">{valor}</span>
        <span className="text-sm opacity-70">/100</span>
      </div>
    </div>
  )
}
