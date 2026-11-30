'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { auth, type Usuario } from '@/lib/auth/auth'

const UsuarioContext = createContext<Usuario | null>(null)

export function useUsuario(): Usuario {
  const u = useContext(UsuarioContext)
  if (!u) throw new Error('useUsuario fora do AuthGuard')
  return u
}

/** Protege as páginas do sistema: sem sessão válida, manda para o login e volta depois. */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const [usuario, setUsuario] = useState<Usuario | null>(null)

  useEffect(() => {
    const verificar = () => {
      const s = auth.sessaoAtual()
      if (!s) {
        setUsuario(null)
        router.replace(`/entrar?proximo=${encodeURIComponent(pathname)}`)
      } else {
        setUsuario(s.usuario)
      }
    }
    verificar()
    window.addEventListener('pagacerto:sessao', verificar)
    window.addEventListener('storage', verificar) // sair em outra aba também sai nesta
    return () => {
      window.removeEventListener('pagacerto:sessao', verificar)
      window.removeEventListener('storage', verificar)
    }
  }, [router, pathname])

  if (!usuario) {
    return (
      <div className="grid min-h-svh place-items-center">
        <Loader2 className="size-6 animate-spin text-muted-foreground" aria-label="Carregando" />
      </div>
    )
  }
  return <UsuarioContext.Provider value={usuario}>{children}</UsuarioContext.Provider>
}
