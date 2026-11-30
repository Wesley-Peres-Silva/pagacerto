import { cn } from '@/lib/utils'

const PALETA = [
  'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  'bg-violet-100 text-violet-800 dark:bg-violet-500/15 dark:text-violet-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  'bg-rose-100 text-rose-800 dark:bg-rose-500/15 dark:text-rose-300',
  'bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300',
]

export function iniciais(nome: string): string {
  return nome
    .split(/\s+/)
    .filter((p) => p.length > 1)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase()
}

/** Avatar com iniciais e cor estável por nome. */
export function Avatar({ nome, className }: { nome: string; className?: string }) {
  const h = [...nome].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7)
  return (
    <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl text-sm font-semibold', PALETA[h % PALETA.length], className)} aria-hidden>
      {iniciais(nome) || '?'}
    </span>
  )
}
