'use client'

import { useEffect, useMemo, useState } from 'react'
import { KeyRound, Landmark, Plus, Search, ShieldCheck, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/painel/avatar'
import { Sparkline } from '@/components/painel/graficos'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { api } from '@/lib/api/cliente'
import type { Fornecedor, Pagamento } from '@/lib/api/tipos'
import { formatarMoeda } from '@/lib/formatar'
import { nomeBanco } from '@/lib/validacao/bancos'
import { formatarCnpj, limparCnpj, validarCnpj } from '@/lib/validacao/cnpj'
import { mascararChave } from '@/lib/validacao/pix'
import { cn } from '@/lib/utils'

const vazio = { razaoSocial: '', nomeFantasia: '', cnpj: '', categoria: '', bancos: '', chaves: '' }

/** Confiança = quanto histórico temos para comparar (mais pagamentos = desvios mais fáceis de perceber). */
function confianca(qtd: number) {
  if (qtd >= 6) return { rotulo: 'Histórico sólido', cls: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', pct: 100 }
  if (qtd >= 3) return { rotulo: 'Histórico em formação', cls: 'bg-amber-500/10 text-amber-700 dark:text-amber-400', pct: 60 }
  return { rotulo: 'Pouco histórico', cls: 'bg-muted text-muted-foreground', pct: 25 }
}

export default function FornecedoresPage() {
  const [fornecedores, setFornecedores] = useState<Fornecedor[] | null>(null)
  const [pagamentos, setPagamentos] = useState<Pagamento[]>([])
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState(false)
  const [form, setForm] = useState(vazio)
  const [erro, setErro] = useState('')

  const carregar = () => {
    api.listarFornecedores().then(setFornecedores)
    api.listarPagamentos().then(setPagamentos)
  }
  useEffect(carregar, [])

  const lista = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return (fornecedores ?? []).filter((f) => !termo || [f.nomeFantasia, f.razaoSocial, f.categoria, f.cnpj].some((t) => t.toLowerCase().includes(termo)))
  }, [fornecedores, busca])

  const totalPago = pagamentos.reduce((a, p) => a + p.valor, 0)

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (!validarCnpj(form.cnpj)) {
      setErro('CNPJ inválido. Aceitamos também o novo CNPJ alfanumérico (ex.: 12.ABC.345/01DE-35).')
      return
    }
    const bancos = form.bancos.split(/[,\s]+/).map((b) => b.replace(/\D/g, '').padStart(3, '0')).filter((b) => b !== '000')
    await api.criarFornecedor({
      razaoSocial: form.razaoSocial.trim(),
      nomeFantasia: form.nomeFantasia.trim() || form.razaoSocial.trim(),
      cnpj: limparCnpj(form.cnpj),
      categoria: form.categoria.trim() || 'Geral',
      bancosHabituais: [...new Set(bancos)],
      chavesPix: form.chaves.split(/[,\s]+/).map((c) => c.trim()).filter(Boolean),
    })
    setAberto(false)
    setForm(vazio)
    setErro('')
    carregar()
  }

  async function remover(f: Fornecedor) {
    if (!window.confirm(`Remover ${f.nomeFantasia}?`)) return
    await api.removerFornecedor(f.id)
    carregar()
  }

  const campo = (k: keyof typeof vazio) => ({ value: form[k], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }) })

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-primary">Base de confiança</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight md:text-4xl">Fornecedores</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">Banco, chaves Pix e histórico de cada fornecedor — é com isso que o PagaCerto percebe quando algo muda.</p>
        </div>
        <button type="button" onClick={() => setAberto(true)} className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 hover:bg-primary/90">
          <Plus className="size-4" aria-hidden /> Novo fornecedor
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { r: 'Fornecedores cadastrados', v: String(fornecedores?.length ?? 0) },
          { r: 'Pagamentos no histórico', v: String(pagamentos.length) },
          { r: 'Total já pago', v: formatarMoeda(totalPago) },
        ].map((x) => (
          <div key={x.r} className="card-interativo rounded-3xl border bg-background p-5">
            <p className="text-sm text-muted-foreground">{x.r}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums">{x.v}</p>
          </div>
        ))}
      </div>

      <label className="relative block sm:w-80">
        <span className="sr-only">Buscar fornecedor</span>
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar por nome, categoria ou CNPJ…"
          className="h-10 w-full rounded-full border bg-background pr-4 pl-10 text-sm outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15"
        />
      </label>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {lista.map((f) => {
          const hist = pagamentos.filter((p) => p.fornecedorId === f.id).sort((a, b) => a.pagoEm.localeCompare(b.pagoEm))
          const total = hist.reduce((a, p) => a + p.valor, 0)
          const media = hist.length ? total / hist.length : null
          const c = confianca(hist.length)
          return (
            <article key={f.id} className="card-interativo group relative flex flex-col rounded-3xl border bg-background p-5">
              <div className="flex items-start gap-3">
                <Avatar nome={f.nomeFantasia} className="size-12 text-base" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold">{f.nomeFantasia}</h2>
                  <p className="truncate text-xs text-muted-foreground">{f.razaoSocial}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">{formatarCnpj(f.cnpj)}</p>
                </div>
                <button
                  type="button"
                  onClick={() => remover(f)}
                  aria-label={`Remover ${f.nomeFantasia}`}
                  className="rounded-lg p-2 text-muted-foreground opacity-0 transition group-hover:opacity-100 hover:bg-muted hover:text-foreground focus-visible:opacity-100"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{f.categoria}</span>
                <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', c.cls)}>
                  <ShieldCheck className="size-3" aria-hidden /> {c.rotulo}
                </span>
              </div>

              <div className="mt-4 rounded-2xl bg-muted/50 p-4">
                <div className="flex items-end justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Total pago</p>
                    <p className="text-xl font-semibold tabular-nums">{formatarMoeda(total)}</p>
                  </div>
                  <p className="text-right text-xs text-muted-foreground">
                    {hist.length} pagamentos
                    <br />
                    média {formatarMoeda(media)}
                  </p>
                </div>
                <Sparkline valores={hist.map((p) => p.valor)} className="mt-2 h-12" />
              </div>

              <dl className="mt-4 grid gap-2.5 text-sm">
                <div className="flex items-start gap-2">
                  <dt>
                    <Landmark className="mt-0.5 size-4 text-muted-foreground" aria-label="Bancos habituais" />
                  </dt>
                  <dd className="flex flex-wrap gap-1.5">
                    {f.bancosHabituais.length ? f.bancosHabituais.map((b) => <span key={b} className="rounded-md border px-2 py-0.5 text-xs">{nomeBanco(b)}</span>) : <span className="text-muted-foreground">Sem banco cadastrado</span>}
                  </dd>
                </div>
                <div className="flex items-start gap-2">
                  <dt>
                    <KeyRound className="mt-0.5 size-4 text-muted-foreground" aria-label="Chaves Pix" />
                  </dt>
                  <dd className="flex min-w-0 flex-wrap gap-1.5">
                    {f.chavesPix.length ? (
                      f.chavesPix.map((k) => (
                        <span key={k} className="max-w-full truncate rounded-md border px-2 py-0.5 font-mono text-xs">
                          {k === f.cnpj ? 'CNPJ da empresa' : mascararChave(k)}
                        </span>
                      ))
                    ) : (
                      <span className="text-muted-foreground">Sem chave Pix</span>
                    )}
                  </dd>
                </div>
              </dl>
            </article>
          )
        })}

        <button
          type="button"
          onClick={() => setAberto(true)}
          className="card-interativo flex min-h-64 flex-col items-center justify-center gap-3 rounded-3xl border border-dashed bg-background/60 p-5 text-muted-foreground hover:text-foreground"
        >
          <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Plus className="size-6" aria-hidden />
          </span>
          <span className="font-medium">Adicionar fornecedor</span>
          <span className="max-w-56 text-center text-xs">Quanto mais completo o cadastro, mais cedo o PagaCerto percebe uma fraude.</span>
        </button>
      </div>

      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="rounded-[28px] p-6 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-lg">Novo fornecedor</DialogTitle>
            <DialogDescription>Use dados fictícios na demonstração.</DialogDescription>
          </DialogHeader>
          <form id="form-fornecedor" onSubmit={salvar} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="razao">Razão social *</Label>
              <Input id="razao" required className="h-10" {...campo('razaoSocial')} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="fantasia">Nome fantasia</Label>
                <Input id="fantasia" className="h-10" {...campo('nomeFantasia')} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="cnpjf">CNPJ *</Label>
                <Input id="cnpjf" required className="h-10 font-mono" placeholder="12.ABC.345/01DE-35" {...campo('cnpj')} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="cat">Categoria</Label>
                <Input id="cat" className="h-10" {...campo('categoria')} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="bancos">Bancos habituais (códigos)</Label>
                <Input id="bancos" className="h-10" placeholder="341, 237" {...campo('bancos')} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="chaves">Chaves Pix conhecidas</Label>
              <Input id="chaves" className="h-10" placeholder="financeiro@empresa.example" {...campo('chaves')} />
            </div>
            {erro && <p className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">{erro}</p>}
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAberto(false)}>
              Cancelar
            </Button>
            <Button type="submit" form="form-fornecedor">
              Salvar fornecedor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
