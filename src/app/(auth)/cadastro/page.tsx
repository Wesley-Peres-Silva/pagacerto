'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, X } from 'lucide-react'
import { CampoSenha } from '@/components/campo-senha'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { auth, ErroAuth } from '@/lib/auth/auth'
import { cn } from '@/lib/utils'

export default function CadastroPage() {
  const router = useRouter()
  const [form, setForm] = useState({ nome: '', empresa: '', email: '', senha: '', confirmacao: '' })
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (auth.sessaoAtual()) router.replace('/app')
  }, [router])

  const regras = [
    { ok: form.senha.length >= 8, texto: 'Pelo menos 8 caracteres' },
    { ok: /[A-Za-z]/.test(form.senha) && /\d/.test(form.senha), texto: 'Letras e números' },
    { ok: !!form.senha && form.senha === form.confirmacao, texto: 'Confirmação igual à senha' },
  ]

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    if (form.senha !== form.confirmacao) {
      setErro('A confirmação não é igual à senha.')
      return
    }
    if (!aceite) {
      setErro('É preciso aceitar os termos para criar a conta.')
      return
    }
    setEnviando(true)
    try {
      await auth.cadastrar(form)
      router.replace('/app/analisar')
    } catch (err) {
      setErro(err instanceof ErroAuth ? err.message : 'Não foi possível criar a conta agora.')
      setEnviando(false)
    }
  }

  const campo = (k: keyof typeof form) => ({
    value: form[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value }),
  })

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Criar conta</h1>
      <p className="mt-1 text-sm text-muted-foreground">Comece a conferir boletos e Pix em menos de 2 minutos.</p>

      <form onSubmit={cadastrar} className="mt-8 flex flex-col gap-4" noValidate>
        <div className="grid gap-2">
          <Label htmlFor="nome">Seu nome</Label>
          <Input id="nome" autoComplete="name" required className="h-10" {...campo('nome')} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="empresa">Empresa</Label>
          <Input id="empresa" autoComplete="organization" required className="h-10" {...campo('empresa')} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="email">E-mail de trabalho</Label>
          <Input id="email" type="email" autoComplete="email" required className="h-10" {...campo('email')} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="senha">Senha</Label>
          <CampoSenha id="senha" autoComplete="new-password" required {...campo('senha')} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="confirmacao">Confirme a senha</Label>
          <CampoSenha id="confirmacao" autoComplete="new-password" required {...campo('confirmacao')} />
        </div>

        <ul className="grid gap-1 text-xs" aria-label="Requisitos da senha">
          {regras.map((r) => (
            <li key={r.texto} className={cn('flex items-center gap-1.5', r.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-muted-foreground')}>
              {r.ok ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
              {r.texto}
            </li>
          ))}
        </ul>

        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
          <span>Li e aceito os termos de uso e a política de privacidade (demonstração).</span>
        </label>

        {erro && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {erro}
          </p>
        )}

        <Button type="submit" size="lg" className="h-10" disabled={enviando}>
          {enviando && <Loader2 className="animate-spin" />}
          {enviando ? 'Criando conta…' : 'Criar conta'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Já tem conta?{' '}
        <Link href="/entrar" className="font-medium text-primary hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  )
}
