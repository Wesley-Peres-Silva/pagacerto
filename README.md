# PagaCerto — antifraude de contas a pagar

> Confira antes de pagar. Boleto adulterado não passa.

O PagaCerto confere um **boleto ou Pix antes de a empresa pagar** e devolve, em segundos, um parecer de risco explicando o porquê. Ele detecta:
- boleto adulterado;
- Pix para a conta errada;
- cobrança em dobro;
- valor fora do padrão do fornecedor.

44% dos pequenos negócios sofreram tentativas de golpe em 12 meses, e só 17% têm proteção digital estruturada (Sebrae/FGV IBRE, 2026). O golpe do boleto adulterado acontece quando o e-mail do fornecedor é invadido e o código de barras é trocado. É um dos mais comuns, e a pequena empresa costuma descobrir só depois de pagar.

> **Projeto de portfólio, em fase de MVP.** Todos os dados são fictícios: os CNPJs começam com `DEMO` e os e-mails usam o domínio reservado `.example`. Os preços da página são ilustrativos.

![Painel do PagaCerto](public/produto/painel.webp)

## O que já funciona

| Tela | O que faz |
|---|---|
| **Página do produto** | Landing com vitrine interativa das telas, números de mercado com fonte, planos e FAQ |
| **Login e cadastro** | Senha com hash PBKDF2 e sal, mensagem de erro genérica, bloqueio após 5 tentativas, sessão com expiração |
| **Painel** | Dinheiro protegido no mês, indicadores com tendência, análises por dia e nível de risco, pendências |
| **Analisar** | Cole a linha digitável ou o Pix copia e cola: escaneamento passo a passo e veredito com medidor de risco |
| **Histórico** | Trilha de auditoria com busca, filtros e o parecer completo de cada decisão |
| **Fornecedores** | Bancos habituais, chaves Pix e histórico, a base que permite perceber quando algo muda |

| Analisar | Histórico | Fornecedores |
|---|---|---|
| ![Analisar](public/produto/analisar.webp) | ![Histórico](public/produto/historico.webp) | ![Fornecedores](public/produto/fornecedores.webp) |

## O motor de risco

Cada análise roda checagens **determinísticas e explicáveis**. Cada uma diz o que verificou e por que gerou alerta:

1. **Integridade do documento**
   - Boleto: dígitos verificadores FEBRABAN (módulo 10 e 11), código de barras ⇄ linha digitável, e fator de vencimento com o novo ciclo iniciado em 22/02/2025.
   - Pix: leitura do BR Code (TLV/EMV) e verificação do CRC16-CCITT.
2. **Beneficiário × fornecedor:** o CNPJ impresso no boleto é comparado com o cadastro. Também valida o **CNPJ alfanumérico** (IN RFB 2.229/2024), em vigor desde julho de 2026.
3. **Pix:** chave conhecida, chave de outro CNPJ, chave de pessoa física (o "laranja") e semelhança do nome do recebedor.
4. **Banco habitual:** alerta quando o fornecedor "troca de banco" sem aviso.
5. **Valor fora do padrão:** compara com a média e o maior valor do histórico.
6. **Duplicidade:** o mesmo documento já pago, ou o mesmo valor pago recentemente.
7. **Vencimento** fora do comum.

A pontuação vai de 0 a 100 e define o nível: baixo, médio ou alto. A IA entra depois, só para ler PDFs e redigir explicações. A decisão de risco continua em regras auditáveis.

## Stack

- **Next.js 16** (App Router, Turbopack), **React 19** e **TypeScript**
- **Tailwind CSS v4** e **shadcn/ui** (Base UI)
- Gráficos em **SVG próprio**, sem biblioteca
- **Vitest**: 31 testes cobrindo validação de boleto, Pix, CNPJ, o motor de risco e as métricas do painel

## Arquitetura

```
src/
  app/
    (site)/        página do produto
    (auth)/        entrar e cadastro
    (produto)/app/ painel, analisar, histórico, fornecedores (rotas protegidas)
  lib/
    validacao/     boleto, pix, cnpj, módulos FEBRABAN (funções puras, testadas)
    risco/         motor de regras de risco
    api/           contrato da API (tipos) + implementação simulada
    auth/          autenticação simulada (mesmo desenho do futuro backend)
    painel/        métricas do dashboard
```

`src/lib/api/tipos.ts` é o **contrato da API**. Hoje `cliente.ts` simula o backend no navegador, com dados por usuário. O próximo passo é o backend em **Java (Spring Boot) ou .NET**, com PostgreSQL, hash de senha forte, sessão em cookie httpOnly e rate limit no servidor. Ele vai cumprir o mesmo contrato, então o front só troca essa camada.

> ⚠️ Nesta fase, autenticação e dados rodam no navegador. Servem para desenhar o fluxo, **não** são segurança real.

## Como rodar

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # testes (vitest)
npm run build
```

Acesso de demonstração: `demo@pagacerto.example` / `demo1234`.

## Próximos passos

- [ ] Backend (Spring Boot ou .NET) cumprindo o contrato de `lib/api/tipos.ts`
- [ ] Leitura de boleto e nota fiscal em PDF com IA
- [ ] Integração com ERP e importação de notas
- [ ] Painel multiempresa para escritórios de contabilidade

---

Feito por **Wesley Peres** · [GitHub](https://github.com/Wesley-Peres-Silva)
