import Link from 'next/link'
import {
  ArrowRight,
  Ban,
  Building2,
  Calculator,
  Check,
  ChevronDown,
  ClipboardPaste,
  Copy,
  EyeOff,
  FileWarning,
  History,
  Landmark,
  Lock,
  Play,
  ScanSearch,
  ShieldCheck,
  TrendingUp,
  TriangleAlert,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { Vitrine } from '@/components/site/vitrine'
import { cn } from '@/lib/utils'

// ─── peças reutilizáveis ───────────────────────────────────────────────────────

const btnPrimario =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
const btnSecundario =
  'inline-flex h-12 items-center justify-center gap-2 rounded-full border bg-background px-6 text-sm font-semibold transition hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

function Marca() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
        <ShieldCheck className="size-5" aria-hidden />
      </span>
      <span>
        Paga<span className="text-primary">Certo</span>
      </span>
    </Link>
  )
}

function Secao({ id, rotulo, titulo, subtitulo, children, className, escuro }: { id?: string; rotulo: string; titulo: React.ReactNode; subtitulo?: string; children: React.ReactNode; className?: string; escuro?: boolean }) {
  return (
    <section id={id} className={cn('relative scroll-mt-20 py-20 md:py-28', className)}>
      <div className="relative mx-auto max-w-6xl px-4 md:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <p className={cn('text-sm font-semibold', escuro ? 'text-emerald-300' : 'text-primary')}>{rotulo}</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance md:text-5xl">{titulo}</h2>
          {subtitulo && <p className={cn('mt-4 text-pretty md:text-lg', escuro ? 'text-white/70' : 'text-muted-foreground')}>{subtitulo}</p>}
        </div>
        <div className="mt-12 md:mt-16">{children}</div>
      </div>
    </section>
  )
}

// ─── hero: card de parecer ─────────────────────────────────────────────────────

const CHECAGENS_HERO = [
  { ok: false, t: 'Beneficiário confere com o fornecedor', d: 'Boleto em nome de Ômega Cobranças Digitais Ltda.' },
  { ok: false, t: 'Banco habitual do fornecedor', d: 'Banco Fictício 999 · habitual: Banco Exemplo 000' },
  { ok: true, t: 'Valor dentro do padrão', d: 'R$ 4.870,00 · média: R$ 4.850,00' },
  { ok: true, t: 'Sem cobrança em duplicidade', d: 'Nenhum pagamento igual nos últimos 90 dias' },
  { ok: true, t: 'Linha digitável válida', d: 'Dígitos verificadores corretos' },
]

function CardParecer() {
  return (
    <div className="relative" aria-label="Exemplo de parecer do PagaCerto" role="img">
      <div className="card-interativo rounded-3xl border bg-background p-4 shadow-2xl shadow-primary/10 sm:p-6">
        <div className="flex items-center gap-2 rounded-full bg-muted px-4 py-2.5 font-mono text-[11px] text-muted-foreground sm:text-xs">
          <ClipboardPaste className="size-4 shrink-0" aria-hidden />
          <span className="truncate">00190.00009 01234.567890 12345.678901 9 99990000487000</span>
        </div>

        <div className="mt-4 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 dark:border-red-500/30 dark:bg-red-500/10">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-red-600 text-white">
            <TriangleAlert className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-red-600 uppercase">Risco alto</p>
            <p className="font-semibold">Beneficiário é outra empresa</p>
            <p className="mt-1 text-sm text-muted-foreground">Fornecedor: Alfa Papelaria Exemplo Ltda · CNPJ 00.000.000/0001-00</p>
          </div>
        </div>

        <ul className="mt-3 divide-y">
          {CHECAGENS_HERO.map((c) => (
            <li key={c.t} className="flex gap-3 py-3">
              <span className={cn('grid size-6 shrink-0 place-items-center rounded-full', c.ok ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400' : 'bg-red-100 text-red-600 dark:bg-red-500/15 dark:text-red-400')}>
                {c.ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
              </span>
              <div>
                <p className="text-sm font-medium">{c.t}</p>
                <p className="text-xs text-muted-foreground">{c.d}</p>
              </div>
            </li>
          ))}
        </ul>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <span className="inline-flex h-11 items-center justify-center rounded-full bg-red-600 text-sm font-semibold text-white">Bloquear pagamento</span>
          <span className="inline-flex h-11 items-center justify-center rounded-full border text-sm font-semibold">Ver detalhes</span>
        </div>
      </div>

      <div className="absolute -bottom-5 left-4 flex items-center gap-2 rounded-full border bg-background px-4 py-2.5 text-sm shadow-lg sm:-left-4">
        <Zap className="size-4 text-primary" aria-hidden />
        Parecer em <strong>2,4 s</strong>
      </div>
    </div>
  )
}

// ─── conteúdo ──────────────────────────────────────────────────────────────────

const NUMEROS = [
  {
    n: '44%',
    t: 'dos pequenos negócios sofreram tentativas de golpe digital ou por telefone em 12 meses',
    fonte: 'Pesquisa Sebrae / FGV IBRE (2026), com 4.466 empreendedores',
    url: 'https://www.mixvale.com.br/2026/11/22/pesquisa-do-sebrae-aponta-44-de-pequenos-negocios-alvos-de-golpes-digitais/',
  },
  {
    n: 'R$ 29 bi',
    t: 'em perdas com golpes envolvendo Pix e boletos, com mais de 24 milhões de vítimas no país',
    fonte: 'Dados apresentados pela Febraban — jul/2024 a jun/2025',
    url: 'https://hojepr.com/golpes-via-pix-e-boletos-atingiram-24-milhoes-de-brasileiros-em-um-ano-diz-febraban/',
  },
  {
    n: '17%',
    t: 'dos pequenos negócios têm proteção digital estruturada — contra 72% das médias e grandes',
    fonte: 'Pesquisa Sebrae / FGV IBRE (2026)',
    url: 'https://www.mixvale.com.br/2026/11/22/pesquisa-do-sebrae-aponta-44-de-pequenos-negocios-alvos-de-golpes-digitais/',
  },
]

const PASSOS = [
  { icon: ClipboardPaste, t: 'Cole o boleto ou Pix', d: 'Linha digitável, código de barras ou Pix copia e cola.' },
  { icon: ScanSearch, t: 'O PagaCerto confere em segundos', d: 'Cruzamos beneficiário, banco, histórico e valor com o cadastro do fornecedor.' },
  { icon: ShieldCheck, t: 'Pague com segurança ou bloqueie', d: 'Receba o parecer baixo, médio ou alto com o motivo. Você decide.' },
]

const GOLPES = [
  { icon: FileWarning, t: 'Boleto adulterado', d: 'Beneficiário do boleto diferente do fornecedor cadastrado.' },
  { icon: Landmark, t: 'Banco diferente do habitual', d: 'Fornecedor que sempre recebeu num banco aparece em outro.' },
  { icon: User, t: 'Pix para pessoa física', d: 'Chave ligada a CPF quando o fornecedor é uma empresa.' },
  { icon: Copy, t: 'Cobrança em dobro', d: 'Mesmo valor e fornecedor já pagos em período recente.' },
  { icon: TrendingUp, t: 'Valor fora do padrão', d: 'Valores muito acima do histórico daquele fornecedor.' },
  { icon: Ban, t: 'Código alterado', d: 'Linha digitável com dígitos inconsistentes ou Pix manipulado.' },
]

const PUBLICO = [
  { icon: Building2, t: 'Donos de PMEs', d: 'Tranquilidade de saber que nenhum pagamento sai sem conferência, mesmo quando você não está.' },
  { icon: Users, t: 'Times financeiros', d: 'Um passo rápido na rotina de contas a pagar, com parecer documentado para cada aprovação.' },
]

const SEGURANCA = [
  { icon: EyeOff, t: 'Dados mascarados', d: 'CNPJs, contas e chaves aparecem mascarados. Só quem precisa vê o dado completo.' },
  { icon: Lock, t: 'Nada é pago pelo sistema', d: 'O PagaCerto só confere. O pagamento continua no seu banco, com você no controle.' },
  { icon: History, t: 'Histórico auditável', d: 'Cada consulta fica registrada com data, usuário e parecer para auditoria.' },
]

// Valores ILUSTRATIVOS (projeto de demonstração) — ainda não há precificação definida.
const PLANOS = [
  { nome: 'Essencial', desc: 'Para quem está começando a conferir.', preco: '97', itens: ['Até 100 consultas/mês', '1 usuário', 'Parecer de risco completo', 'Histórico de 90 dias'] },
  { nome: 'Empresa', desc: 'Para times financeiros de PMEs.', preco: '247', itens: ['Até 600 consultas/mês', 'Até 5 usuários', 'Cadastro de fornecedores', 'Alertas de duplicidade', 'Histórico ilimitado'], destaque: true },
  { nome: 'Contador', desc: 'Para escritórios com carteira de clientes.', preco: '597', itens: ['Até 20 empresas clientes', 'Painel multiempresa', 'Condição de revenda', 'Suporte prioritário'] },
]

const FAQ = [
  { p: 'O PagaCerto faz o pagamento por mim?', r: 'Não. Ele só confere o boleto ou o Pix e dá um parecer. O pagamento continua sendo feito por você, no banco que a empresa já usa.' },
  { p: 'Preciso integrar com meu banco ou ERP?', r: 'Não para começar: basta colar o código. Integrações com ERP e importação de notas estão no plano de evolução do produto.' },
  { p: 'Como ele sabe qual é o banco do fornecedor?', r: 'Pelo cadastro e pelo histórico: o banco de cada boleto já pago fica registrado. Quando aparece um banco diferente do habitual, você é avisado.' },
  { p: 'Meus dados ficam seguros?', r: 'Os dados sensíveis aparecem mascarados, o acesso é por usuário e cada consulta fica registrada para auditoria. Os dados são tratados de acordo com a LGPD.' },
]

// ─── página ────────────────────────────────────────────────────────────────────

export default function SitePage() {
  return (
    <div className="bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b-2 border-primary/60 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Marca />
          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex" aria-label="Seções">
            <a href="#como-funciona" className="hover:text-foreground">Como funciona</a>
            <a href="#por-dentro" className="hover:text-foreground">Por dentro</a>
            <a href="#para-quem" className="hover:text-foreground">Para quem é</a>
            <a href="#precos" className="hover:text-foreground">Preços</a>
            <a href="#duvidas" className="hover:text-foreground">Dúvidas</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link href="/entrar" className="hidden px-3 text-sm font-semibold sm:inline">Entrar</Link>
            <Link href="/cadastro" className={cn(btnPrimario, 'h-10 px-5')}>Testar grátis</Link>
          </div>
        </div>
      </header>

      <main>
        {/* hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="textura-pontos pointer-events-none absolute inset-0" />
          <div aria-hidden className="pointer-events-none absolute -top-40 right-0 size-[640px] rounded-full bg-primary/10 blur-3xl" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 py-16 md:px-6 md:py-24 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="size-3.5 text-primary" aria-hidden /> Antifraude de contas a pagar
              </span>
              <h1 className="mt-6 text-5xl font-semibold tracking-tight text-balance md:text-6xl">
                Confira antes de pagar. <span className="text-primary">Boleto adulterado não passa.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">
                Cole o código do boleto ou do Pix e receba, em segundos, um parecer de risco explicando o porquê. Sem mudar o jeito que sua empresa paga.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/cadastro" className={btnPrimario}>
                  Testar grátis <ArrowRight className="size-4" aria-hidden />
                </Link>
                <a href="#por-dentro" className={btnSecundario}>
                  <Play className="size-4" aria-hidden /> Ver demonstração
                </a>
              </div>
              <p className="mt-4 text-sm text-muted-foreground">14 dias grátis · sem cartão de crédito</p>
            </div>
            <CardParecer />
          </div>
        </section>

        {/* números */}
        <section className="border-y border-primary/10 bg-[#f2f8f5] dark:bg-emerald-950/20" aria-label="O tamanho do problema">
          <div className="mx-auto grid max-w-6xl gap-5 px-4 py-14 md:grid-cols-3 md:px-6">
            {NUMEROS.map((x) => (
              <div key={x.t} className="card-interativo card-alerta rounded-3xl border border-red-200 bg-background p-7 dark:border-red-500/30">
                <p className="text-5xl font-semibold tracking-tight text-red-600 dark:text-red-400">{x.n}</p>
                <p className="mt-3 text-muted-foreground">{x.t}</p>
                <p className="mt-2 text-xs text-muted-foreground/80">
                  Fonte:{' '}
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
                    {x.fonte}
                  </a>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* como funciona */}
        <Secao id="como-funciona" rotulo="Como funciona" titulo="Três passos antes de cada pagamento" subtitulo="Funciona com o banco que você já usa. Nenhuma integração obrigatória para começar.">
          <div className="grid gap-5 md:grid-cols-3">
            {PASSOS.map(({ icon: Icon, t, d }, i) => (
              <div key={t} className="card-interativo rounded-3xl border bg-background p-7 shadow-sm">
                <div className="flex items-start justify-between">
                  <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <span className="text-5xl font-semibold text-muted-foreground/25 tabular-nums">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-lg font-semibold">{t}</h3>
                <p className="mt-2 text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm font-medium">
            <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-4 py-1.5 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"><span className="size-2 rounded-full bg-emerald-500" />Risco baixo</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-amber-100 px-4 py-1.5 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"><span className="size-2 rounded-full bg-amber-500" />Risco médio</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-1.5 text-red-700 dark:bg-red-500/15 dark:text-red-300"><span className="size-2 rounded-full bg-red-500" />Risco alto</span>
          </div>
        </Secao>

        {/* veja por dentro */}
        <Secao
          id="por-dentro"
          rotulo="Veja por dentro"
          titulo="Conheça o que você vai contratar"
          subtitulo="Passeie pelas telas do PagaCerto: do painel com o dinheiro protegido ao parecer de cada pagamento."
          className="overflow-hidden bg-[#f2f8f5] dark:bg-emerald-950/20"
        >
          <div aria-hidden className="textura-pontos pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative">
            <Vitrine />
          </div>
        </Secao>

        {/* o que detecta */}
        <Secao
          escuro
          rotulo="O que ele detecta"
          titulo="Os golpes mais comuns, pegos antes do Pix sair"
          subtitulo="Cada pagamento passa por checagens que um financeiro com pressa não consegue fazer a olho."
          className="overflow-hidden bg-[#04382b] text-white"
        >
          <div aria-hidden className="pointer-events-none absolute -top-32 left-1/4 size-[520px] rounded-full bg-emerald-400/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -right-20 -bottom-40 size-[420px] rounded-full bg-red-500/10 blur-3xl" />
          <div className="relative grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GOLPES.map(({ icon: Icon, t, d }) => (
              <div key={t} className="card-interativo card-vidro rounded-3xl border bg-white/[0.04] p-6 backdrop-blur-sm">
                <span className="grid size-11 place-items-center rounded-xl bg-red-500/15 text-red-300 ring-1 ring-red-400/20">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-6 font-semibold">{t}</h3>
                <p className="mt-1.5 text-sm text-white/65">{d}</p>
              </div>
            ))}
          </div>
        </Secao>

        {/* para quem */}
        <Secao id="para-quem" rotulo="Para quem é" titulo="Feito para quem paga as contas da empresa">
          <div className="grid gap-5 md:grid-cols-3">
            {PUBLICO.map(({ icon: Icon, t, d }) => (
              <div key={t} className="card-interativo rounded-3xl border bg-background p-7 shadow-sm">
                <Icon className="size-7 text-primary" aria-hidden />
                <h3 className="mt-6 text-xl font-semibold">{t}</h3>
                <p className="mt-2 text-muted-foreground">{d}</p>
              </div>
            ))}
            <div className="card-interativo card-escuro rounded-3xl bg-[#04382b] p-7 text-white">
              <Calculator className="size-7" aria-hidden />
              <h3 className="mt-6 text-xl font-semibold">Escritórios de contabilidade</h3>
              <p className="mt-2 text-white/75">Ofereça o PagaCerto à sua carteira de clientes com painel multiempresa e condição de revenda.</p>
              <a href="#contato" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold">
                Conheça o programa de parceiros <ArrowRight className="size-4" aria-hidden />
              </a>
            </div>
          </div>
        </Secao>

        {/* segurança */}
        <section className="border-y border-primary/10 py-20 md:py-28 bg-[#f2f8f5] dark:bg-emerald-950/20">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 md:px-6 lg:grid-cols-[1fr_1.3fr]">
            <div>
              <p className="text-sm font-semibold text-primary">Segurança e LGPD</p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance md:text-4xl">Seus dados protegidos, sua operação no controle</h2>
              <p className="mt-4 text-muted-foreground">Tratamento de dados em conformidade com a LGPD, criptografia em trânsito e em repouso.</p>
            </div>
            <div className="flex flex-col gap-4">
              {SEGURANCA.map(({ icon: Icon, t, d }) => (
                <div key={t} className="card-interativo flex gap-4 rounded-2xl border bg-background p-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-semibold">{t}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* preços */}
        <Secao id="precos" rotulo="Preços" titulo="Planos simples, sem surpresa na fatura" subtitulo="Comece com 14 dias grátis em qualquer plano.">
          <div className="grid items-stretch gap-5 md:grid-cols-3">
            {PLANOS.map((p) => (
              <div key={p.nome} className={cn('card-interativo relative flex flex-col rounded-3xl border bg-background p-7 shadow-sm', p.destaque && 'border-2 border-primary shadow-xl shadow-primary/10')}>
                {p.destaque && <span className="absolute -top-3 left-7 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">Mais escolhido</span>}
                <h3 className="text-lg font-semibold">{p.nome}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{p.desc}</p>
                <p className="mt-6 text-4xl font-semibold tracking-tight">
                  R$ {p.preco}<span className="text-base font-normal text-muted-foreground">/mês</span>
                </p>
                <ul className="mt-6 flex flex-1 flex-col gap-3 text-sm">
                  {p.itens.map((i) => (
                    <li key={i} className="flex items-center gap-2">
                      <Check className="size-4 text-primary" aria-hidden /> {i}
                    </li>
                  ))}
                </ul>
                <Link href="/cadastro" className={cn(p.destaque ? btnPrimario : btnSecundario, 'mt-8 w-full')}>
                  Testar grátis
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-xs text-muted-foreground">Valores ilustrativos — projeto em demonstração, sem cobrança.</p>
        </Secao>

        {/* faq */}
        <Secao id="duvidas" rotulo="Dúvidas" titulo="Perguntas frequentes" className="pt-0 md:pt-0">
          <div className="mx-auto max-w-3xl rounded-3xl border bg-background px-6 shadow-sm">
            {FAQ.map((f) => (
              <details key={f.p} className="group border-b py-5 last:border-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold">
                  {f.p}
                  <ChevronDown className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180" aria-hidden />
                </summary>
                <p className="mt-3 text-muted-foreground">{f.r}</p>
              </details>
            ))}
          </div>
        </Secao>

        {/* CTA final */}
        <section id="contato" className="px-4 pb-20 md:px-6">
          <div className="mx-auto max-w-6xl rounded-3xl bg-[#04382b] px-6 py-16 text-center text-white md:py-20">
            <h2 className="mx-auto max-w-3xl text-3xl font-semibold tracking-tight text-balance md:text-5xl">O próximo boleto pode ser um golpe. Confira antes.</h2>
            <p className="mt-4 text-white/75">Comece hoje, em menos de 2 minutos, sem cartão de crédito.</p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/cadastro" className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-sm font-semibold text-[#04382b] hover:bg-white/90">
                Testar grátis <ArrowRight className="size-4" aria-hidden />
              </Link>
              <a href="mailto:contato@pagacerto.example" className="inline-flex h-12 items-center rounded-full border border-white/30 px-6 text-sm font-semibold hover:bg-white/10">
                Falar com vendas
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-primary/10 bg-[#f2f8f5] dark:bg-emerald-950/20">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
          <div>
            <Marca />
            <p className="mt-3 text-sm text-muted-foreground">PagaCerto Tecnologia Ltda (fictícia) · projeto de demonstração</p>
          </div>
          <nav className="flex flex-wrap gap-6 text-sm text-muted-foreground" aria-label="Rodapé">
            <a href="#" className="hover:text-foreground">Termos de uso</a>
            <a href="#" className="hover:text-foreground">Privacidade</a>
            <a href="#" className="hover:text-foreground">LGPD</a>
            <a href="#contato" className="hover:text-foreground">Contato</a>
          </nav>
          <p className="text-sm text-muted-foreground">© 2026 PagaCerto</p>
        </div>
      </footer>
    </div>
  )
}
