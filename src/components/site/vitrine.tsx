'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Building2, History, LayoutDashboard, Pause, Play, ScanSearch } from 'lucide-react'
import { cn } from '@/lib/utils'

const TELAS = [
  {
    id: 'painel',
    rotulo: 'Painel',
    icon: LayoutDashboard,
    url: 'painel',
    titulo: 'Quanto você protegeu, num relance',
    texto: 'Dinheiro barrado no mês, alertas de risco e os pagamentos que ainda pedem sua decisão.',
    alt: 'Painel do PagaCerto com dinheiro protegido no mês, indicadores e gráfico de análises por nível de risco',
  },
  {
    id: 'analisar',
    rotulo: 'Analisar',
    icon: ScanSearch,
    url: 'analisar',
    titulo: 'O veredito antes de pagar',
    texto: 'Cole o boleto ou o Pix e veja o nível de risco, o motivo de cada alerta e a decisão a tomar.',
    alt: 'Tela de análise do PagaCerto mostrando um boleto adulterado com risco alto e as checagens feitas',
  },
  {
    id: 'historico',
    rotulo: 'Histórico',
    icon: History,
    url: 'historico',
    titulo: 'Cada decisão registrada',
    texto: 'Trilha de auditoria com o parecer, o motivo e quem pagou ou bloqueou — com busca e filtros.',
    alt: 'Histórico do PagaCerto com análises agrupadas por dia, nível de risco e decisão',
  },
  {
    id: 'fornecedores',
    rotulo: 'Fornecedores',
    icon: Building2,
    url: 'fornecedores',
    titulo: 'A base que pega a fraude',
    texto: 'Bancos, chaves Pix e histórico de cada fornecedor: é assim que o PagaCerto percebe quando algo muda.',
    alt: 'Cadastro de fornecedores do PagaCerto com bancos habituais, chaves Pix e total pago',
  },
] as const

const DURACAO_MS = 4000

/** Vitrine das telas do sistema: abas clicáveis que também avançam sozinhas. */
export function Vitrine() {
  const [ativa, setAtiva] = useState(0)
  const [pausado, setPausado] = useState(false)
  const [hover, setHover] = useState(false)
  const [ciclo, setCiclo] = useState(0) // reinicia a barra de progresso
  const [reduzido, setReduzido] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const parado = pausado || hover || reduzido

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const atualizar = () => setReduzido(mq.matches)
    queueMicrotask(atualizar)
    mq.addEventListener('change', atualizar)
    return () => mq.removeEventListener('change', atualizar)
  }, [])

  useEffect(() => {
    if (parado) return
    timer.current = setTimeout(() => {
      setAtiva((a) => (a + 1) % TELAS.length)
      setCiclo((c) => c + 1)
    }, DURACAO_MS)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [ativa, parado, ciclo])

  function escolher(i: number) {
    setAtiva(i)
    setCiclo((c) => c + 1)
  }

  const tela = TELAS[ativa]

  return (
    <div onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      {/* abas */}
      <div className="mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-2xl border border-primary/15 bg-background p-1.5 shadow-sm" role="tablist" aria-label="Telas do sistema">
        {TELAS.map((t, i) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`aba-${t.id}`}
            aria-selected={i === ativa}
            aria-controls="vitrine-painel"
            onClick={() => escolher(i)}
            className={cn(
              'relative flex shrink-0 items-center gap-2 overflow-hidden rounded-xl px-4 py-2.5 text-sm font-medium text-muted-foreground transition hover:text-foreground',
              i === ativa && 'bg-[#04382b] text-white hover:text-white',
            )}
          >
            <t.icon className="size-4" aria-hidden />
            {t.rotulo}
            {i === ativa && !parado && (
              <span key={ciclo} aria-hidden className="vitrine-progresso absolute inset-x-0 bottom-0 h-0.5 origin-left bg-emerald-300" style={{ animationDuration: `${DURACAO_MS}ms` }} />
            )}
          </button>
        ))}
      </div>

      {/* legenda */}
      <div className="mx-auto mt-6 max-w-2xl text-center" aria-live="polite">
        <h3 className="text-xl font-semibold tracking-tight">{tela.titulo}</h3>
        <p className="mt-1 text-muted-foreground">{tela.texto}</p>
      </div>

      {/* janela do navegador */}
      <div className="relative mt-8">
        <div aria-hidden className="pointer-events-none absolute inset-x-10 top-10 -bottom-10 rounded-[40px] bg-primary/25 blur-3xl" />
        <figure id="vitrine-painel" role="tabpanel" aria-labelledby={`aba-${tela.id}`} className="relative overflow-hidden rounded-[22px] border border-primary/20 bg-background shadow-2xl shadow-primary/20">
          <div className="flex items-center gap-2 border-b bg-muted/60 px-4 py-3">
            <span className="size-3 rounded-full bg-red-400/80" />
            <span className="size-3 rounded-full bg-amber-400/80" />
            <span className="size-3 rounded-full bg-emerald-400/80" />
            <span className="mx-auto hidden rounded-full bg-background px-4 py-1 font-mono text-xs text-muted-foreground sm:block">app.pagacerto.example/{tela.url}</span>
            <button
              type="button"
              onClick={() => setPausado((p) => !p)}
              className="ml-auto grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-background hover:text-foreground sm:ml-0"
              aria-label={pausado ? 'Retomar a troca automática de telas' : 'Pausar a troca automática de telas'}
            >
              {pausado ? <Play className="size-3.5" /> : <Pause className="size-3.5" />}
            </button>
          </div>
          <div className="relative aspect-[16/10]">
            {TELAS.map((t, i) => (
              <Image
                key={t.id}
                src={`/produto/${t.id}.webp`}
                alt={i === ativa ? t.alt : ''}
                aria-hidden={i !== ativa}
                fill
                sizes="(min-width: 1152px) 1152px, 100vw"
                priority={i === 0}
                className={cn('object-cover object-top transition-opacity duration-500', i === ativa ? 'opacity-100' : 'opacity-0')}
              />
            ))}
          </div>
        </figure>
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">Telas reais do produto com dados fictícios de demonstração.</p>
    </div>
  )
}
