const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function formatarMoeda(valor: number | null | undefined): string {
  return valor == null ? '—' : moeda.format(valor)
}

/** Aceita ISO (yyyy-mm-dd ou data-hora) e devolve dd/mm/aaaa. */
export function formatarData(iso: string | null | undefined): string {
  if (!iso) return '—'
  if (iso.length > 10) {
    const dt = new Date(iso)
    return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`
  }
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export function formatarDataHora(iso: string): string {
  const dt = new Date(iso)
  return `${formatarData(iso)} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`
}

/** Data local em ISO (yyyy-mm-dd), deslocada em `dias`. */
export function isoLocal(dias = 0, base = new Date()): string {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
