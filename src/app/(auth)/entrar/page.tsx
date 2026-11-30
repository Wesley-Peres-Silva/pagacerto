'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Info, Loader2 } from 'lucide-react'
import { CampoSenha } from '@/components/campo-senha'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { auth, ErroAuth, USUARIO_DEMO } from '@/lib/auth/auth'

/** Só aceita destinos internos do sistema (evita redirecionamento aberto). */
function destinoSeguro(proximo: string | null): string {
  return proximo && proximo.startsWith('/app') && !proximo.startsWith('//') ? proximo : '/app'
}

export default function EntrarPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [lembrar, setLembrar] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const destino = () => destinoSeguro(new URLSearchParams(window.location.search).get('proximo'))

  useEffect(() => {
    if (auth.sessaoAtual()) {
      router.replace(destino())
      return
    }
    // "Ver demonstração" na página inicial: entra direto com a conta de teste
    if (new URLSearchParams(window.location.search).get('demo') === '1') {
      auth.entrar(USUARIO_DEMO.email, USUARIO_DEMO.senha, false).then(() => router.replace('/app/analisar'))
    }
  }, [router])

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await auth.entrar(email, senha, lembrar)
      router.replace(destino())
    } catch (err) {
      setErro(err instanceof ErroAuth ? err.message : 'Não foi possível entrar agora. Tente novamente.')
      setEnviando(false)
    }
  }

  function usarDemo() {
    setEmail(USUARIO_DEMO.email)
    setSenha(USUARIO_DEMO.senha)
    setErro('')
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">Entrar</h1>
      <p className="mt-1 text-sm text-muted-foreground">Acesse sua conta para conferir os pagamentos.</p>

      <form onSubmit={entrar} className="mt-8 flex flex-col gap-4" noValidate>
        <div className="grid gap-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10" />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="senha">Senha</Label>
            <button type="button" className="text-xs text-primary hover:underline" onClick={() => setErro('Recuperação de senha chega com o backend. Na demonstração, use o acesso de teste.')}>
              Esqueci a senha
            </button>
          </div>
          <CampoSenha id="senha" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input type="checkbox" checked={lembrar} onChange={(e) => setLembrar(e.target.checked)} className="size-4 accent-[var(--primary)]" />
          Manter conectado por 30 dias
        </label>

        {erro && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {erro}
          </p>
        )}

        <Button type="submit" size="lg" className="h-10" disabled={enviando || !email || !senha}>
          {enviando && <Loader2 className="animate-spin" />}
          {enviando ? 'Entrando…' : 'Entrar'}
        </Button>
      </form>

      <div className="mt-6 flex gap-3 rounded-lg border border-dashed p-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <div>
          <p className="font-medium">Acesso de demonstração</p>
          <p className="mt-0.5 text-muted-foreground">
            {USUARIO_DEMO.email} · {USUARIO_DEMO.senha}
          </p>
          <button type="button" onClick={usarDemo} className="mt-1 text-primary hover:underline">
            Preencher automaticamente
          </button>
        </div>
      </div>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Ainda não tem conta?{' '}
        <Link href="/cadastro" className="font-medium text-primary hover:underline">
          Criar conta grátis
        </Link>
      </p>
    </div>
  )
}
