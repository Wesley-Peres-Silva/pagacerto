/** Códigos de compensação (COMPE) dos bancos mais comuns — o suficiente para a demo. */
export const BANCOS: Record<string, string> = {
  '001': 'Banco do Brasil',
  '033': 'Santander',
  '077': 'Banco Inter',
  '104': 'Caixa Econômica Federal',
  '197': 'Stone',
  '208': 'BTG Pactual',
  '237': 'Bradesco',
  '260': 'Nu Pagamentos (Nubank)',
  '290': 'PagSeguro',
  '323': 'Mercado Pago',
  '336': 'C6 Bank',
  '341': 'Itaú Unibanco',
  '380': 'PicPay',
  '422': 'Safra',
  '748': 'Sicredi',
  '756': 'Sicoob',
}

export function nomeBanco(codigo: string): string {
  return BANCOS[codigo] ?? `Banco ${codigo}`
}
