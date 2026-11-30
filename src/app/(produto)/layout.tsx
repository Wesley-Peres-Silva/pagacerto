import { AppShell } from '@/components/app-shell'
import { AuthGuard } from '@/components/auth-guard'

export default function ProdutoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-muted/40">
      <AuthGuard>
        <AppShell>{children}</AppShell>
      </AuthGuard>
    </div>
  )
}
