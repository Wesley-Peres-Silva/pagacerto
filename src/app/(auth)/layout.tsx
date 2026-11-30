import Link from 'next/link'
import { Check, ShieldCheck } from 'lucide-react'

const PONTOS = ['Boleto adulterado e Pix para conta errada', 'Cobrança em dobro e valor fora do padrão', 'Parecer explicado, em segundos']

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* painel da marca */}
      <aside className="relative hidden overflow-hidden bg-[#04382b] p-12 text-white lg:flex lg:flex-col">
        <div aria-hidden className="pointer-events-none absolute -right-32 -bottom-32 size-[520px] rounded-full bg-primary/40 blur-3xl" />
        <Link href="/" className="relative flex items-center gap-2 text-lg font-semibold">
          <span className="grid size-8 place-items-center rounded-lg bg-white text-[#04382b]">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          PagaCerto
        </Link>
        <div className="relative mt-auto max-w-md">
          <h2 className="text-4xl font-semibold tracking-tight text-balance">Confira antes de pagar. Boleto adulterado não passa.</h2>
          <ul className="mt-8 flex flex-col gap-3 text-white/85">
            {PONTOS.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span className="grid size-6 place-items-center rounded-full bg-white/15">
                  <Check className="size-3.5" aria-hidden />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-12 text-xs text-white/60">Projeto de demonstração — dados fictícios.</p>
      </aside>

      {/* formulário */}
      <main className="flex flex-col px-4 py-8 sm:px-8">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold lg:hidden">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          Paga<span className="-ml-2 text-primary">Certo</span>
        </Link>
        <div className="m-auto w-full max-w-sm py-10">{children}</div>
      </main>
    </div>
  )
}
