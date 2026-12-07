'use client'

import { useMemo, useState } from 'react'
import { Check, ClipboardPaste, Clock, Copy, RotateCcw } from 'lucide-react'
import { formatarDecimal, formatarHoras, somarHoras } from '@/lib/horas/somar'
import { cn } from '@/lib/utils'

// Calculadora de horas: cola a coluna do Excel e soma. Nada é salvo nem enviado —
// o texto fica só na memória desta aba do navegador.

export default function HorasPage() {
  const [texto, setTexto] = useState('')
  const [copiado, setCopiado] = useState<string | null>(null)
  const r = useMemo(() => somarHoras(texto), [texto])
  const total = formatarHoras(r.totalSegundos)
  const decimal = formatarDecimal(r.totalSegundos)

  async function colar() {
    try {
      const txt = await navigator.clipboard.readText()
      if (txt) setTexto(txt)
    } catch {
      /* sem permissão de leitura — o usuário cola com Ctrl+V / Cmd+V */
    }
  }

  async function copiar(valor: string) {
    try {
      await navigator.clipboard.writeText(valor)
      setCopiado(valor)
      setTimeout(() => setCopiado(null), 1500)
    } catch {
      /* ignora */
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
          <Clock className="size-6 text-primary" aria-hidden /> Calcular horas
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Copie a coluna de horas no Excel e cole aqui. A soma aparece na hora. Nada é salvo nem enviado.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section className="flex flex-col gap-3 rounded-2xl border bg-background p-5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="horas" className="text-sm font-medium">Horas (uma por linha)</label>
            <div className="flex gap-2">
              <button type="button" onClick={colar} className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                <ClipboardPaste className="size-3.5" aria-hidden /> Colar
              </button>
              <button type="button" onClick={() => setTexto('')} disabled={!texto} className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium hover:bg-muted disabled:opacity-40">
                <RotateCcw className="size-3.5" aria-hidden /> Limpar
              </button>
            </div>
          </div>
          <textarea
            id="horas"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder={'08:30\n07:45\n09:00\n-01:15'}
            spellCheck={false}
            className="min-h-[320px] w-full resize-y rounded-xl border border-input bg-background p-4 font-mono text-sm outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
          />
          <p className="text-xs text-muted-foreground">
            Aceita 08:30, 8:30:15, 37:45, horas negativas (-01:15, - 00:30 ou (00:30)), 8h30, 45min e decimais (8,5 = 8h30). Pode colar várias colunas: cada célula entra na soma.
          </p>
        </section>

        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl bg-[#04382b] p-6 text-white">
            <p className="text-xs font-semibold tracking-wider text-white/55 uppercase">Total</p>
            <p className="mt-1 font-mono text-5xl font-semibold tabular-nums">{total}</p>
            <p className="mt-1 text-sm text-white/65">{decimal} horas decimais</p>
            <div className="mt-4 flex gap-2">
              {[total, decimal].map((v, i) => (
                <button key={i} type="button" onClick={() => copiar(v)} className="flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-medium hover:bg-white/20">
                  {copiado === v ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
                  {i === 0 ? 'Copiar HH:MM' : 'Copiar decimal'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border bg-background p-4">
              <p className="text-xs text-muted-foreground">Somadas</p>
              <p className="text-2xl font-semibold tabular-nums">{r.validas}</p>
            </div>
            <div className={cn('rounded-2xl border bg-background p-4', r.ignoradas > 0 && 'border-amber-300 bg-amber-50')}>
              <p className="text-xs text-muted-foreground">Ignoradas</p>
              <p className="text-2xl font-semibold tabular-nums">{r.ignoradas}</p>
            </div>
          </div>

          {r.ignoradas > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm">
              <p className="font-medium text-amber-900">Não entraram na soma:</p>
              <ul className="mt-2 flex flex-col gap-1 text-amber-900/80">
                {r.linhas.filter((l) => l.segundos === null).slice(0, 8).map((l, i) => (
                  <li key={i} className="truncate">
                    Linha {l.linha}: <span className="font-mono">{l.original}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-amber-900/70">Normal para o cabeçalho da coluna. Se for uma hora, confira o formato.</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
