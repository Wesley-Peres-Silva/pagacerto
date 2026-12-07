'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Building2, Clock, History, LayoutDashboard, LogOut, ScanSearch, ShieldCheck } from 'lucide-react'
import { useUsuario } from '@/components/auth-guard'
import { iniciais } from '@/components/painel/avatar'
import { auth } from '@/lib/auth/auth'
import { cn } from '@/lib/utils'

const NAV = [
  { href: '/app', label: 'Painel', icon: LayoutDashboard },
  { href: '/app/analisar', label: 'Analisar', icon: ScanSearch },
  { href: '/app/historico', label: 'Histórico', icon: History },
  { href: '/app/fornecedores', label: 'Fornecedores', icon: Building2 },
  { href: '/app/horas', label: 'Horas', icon: Clock },
]

function Marca({ claro }: { claro?: boolean }) {
  return (
    <Link href="/app" className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
      <span className={cn('grid size-9 place-items-center rounded-xl', claro ? 'bg-white text-[#04382b]' : 'bg-primary text-primary-foreground')}>
        <ShieldCheck className="size-5" aria-hidden />
      </span>
      <span>
        Paga<span className={claro ? 'text-emerald-300' : 'text-primary'}>Certo</span>
      </span>
    </Link>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const usuario = useUsuario()
  const ativo = (href: string) => (href === '/app' ? pathname === '/app' : pathname.startsWith(href))
  const sair = () => {
    auth.sair()
    router.replace('/entrar')
  }

  return (
    <div className="flex min-h-svh">
      {/* barra lateral (desktop) */}
      <aside className="sticky top-0 hidden h-svh w-[264px] shrink-0 flex-col overflow-hidden bg-[#04382b] p-5 text-white lg:flex">
        <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-emerald-400/20 blur-3xl" />
        <div className="relative">
          <Marca claro />
        </div>

        <Link
          href="/app/analisar"
          className="relative mt-8 flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#04382b] shadow-lg shadow-black/20 transition hover:bg-emerald-50"
        >
          <ScanSearch className="size-4" aria-hidden /> Analisar pagamento
        </Link>

        <nav className="relative mt-8 flex flex-col gap-1" aria-label="Principal">
          <p className="px-3 pb-2 text-[11px] font-semibold tracking-wider text-white/40 uppercase">Menu</p>
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={ativo(href) ? 'page' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 transition-colors hover:bg-white/8 hover:text-white',
                ativo(href) && 'bg-white/12 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]',
              )}
            >
              <Icon className={cn('size-[18px]', ativo(href) && 'text-emerald-300')} aria-hidden />
              {label}
            </Link>
          ))}
        </nav>

        <div className="relative mt-auto flex flex-col gap-3">
          <div className="rounded-xl bg-white/6 p-3 text-xs text-white/60">
            <p className="font-medium text-white/85">Ambiente de demonstração</p>
            <p className="mt-0.5">Todos os dados são fictícios.</p>
          </div>
          <div className="flex items-center gap-3 rounded-xl bg-white/6 p-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-400/20 text-sm font-semibold text-emerald-200">{iniciais(usuario.nome)}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{usuario.nome}</p>
              <p className="truncate text-xs text-white/55">{usuario.empresa}</p>
            </div>
            <button type="button" onClick={sair} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Sair" title="Sair">
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* topo (mobile/tablet) */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between bg-[#04382b] px-4 text-white lg:hidden">
          <Marca claro />
          <button type="button" onClick={sair} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-white/75 hover:bg-white/10" aria-label="Sair">
            <LogOut className="size-4" /> Sair
          </button>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:py-10">{children}</main>

        {/* navegação inferior (mobile/tablet) */}
        <nav className="fixed inset-x-3 bottom-3 z-20 grid grid-cols-5 rounded-2xl border bg-background/95 p-1.5 shadow-xl backdrop-blur lg:hidden" aria-label="Principal">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={ativo(href) ? 'page' : undefined}
              className={cn('flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium text-muted-foreground', ativo(href) && 'bg-primary/10 text-primary')}
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}
