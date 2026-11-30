'use client'

import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react'
import type { Decisao, NivelRisco, StatusChecagem } from '@/lib/api/tipos'
import { cn } from '@/lib/utils'

export const ROTULO_NIVEL: Record<NivelRisco, string> = { baixo: 'Risco baixo', medio: 'Risco médio', alto: 'Risco alto' }

const COR_NIVEL: Record<NivelRisco, string> = {
  baixo: 'bg-emerald-100 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-500/15 dark:text-emerald-300',
  medio: 'bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-300',
  alto: 'bg-red-100 text-red-800 ring-red-600/20 dark:bg-red-500/15 dark:text-red-300',
}

export function NivelBadge({ nivel, className }: { nivel: NivelRisco; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset', COR_NIVEL[nivel], className)}>
      {ROTULO_NIVEL[nivel]}
    </span>
  )
}

const ICONE: Record<StatusChecagem, { Icon: typeof Info; cor: string; rotulo: string }> = {
  ok: { Icon: CheckCircle2, cor: 'text-emerald-600 dark:text-emerald-400', rotulo: 'OK' },
  info: { Icon: Info, cor: 'text-sky-600 dark:text-sky-400', rotulo: 'Informação' },
  atencao: { Icon: AlertTriangle, cor: 'text-amber-600 dark:text-amber-400', rotulo: 'Atenção' },
  critico: { Icon: AlertOctagon, cor: 'text-red-600 dark:text-red-400', rotulo: 'Crítico' },
}

export function IconeStatus({ status }: { status: StatusChecagem }) {
  const { Icon, cor, rotulo } = ICONE[status]
  return <Icon className={cn('mt-0.5 size-5 shrink-0', cor)} aria-label={rotulo} />
}

const ROTULO_DECISAO: Record<Decisao, string> = { pendente: 'Pendente', pago: 'Pago', bloqueado: 'Bloqueado' }
const COR_DECISAO: Record<Decisao, string> = {
  pendente: 'text-muted-foreground',
  pago: 'text-emerald-700 dark:text-emerald-400',
  bloqueado: 'text-red-700 dark:text-red-400',
}

export function DecisaoTexto({ decisao }: { decisao: Decisao }) {
  return <span className={cn('text-sm font-medium', COR_DECISAO[decisao])}>{ROTULO_DECISAO[decisao]}</span>
}
