# Biblioteca Shopify

Plataforma de vídeo-formação para clientes Shopify recém-criados pela Inês
Morais (Shopify Partner & Web Design).

> **Cliente:** Inês Morais — agência de construção de lojas Shopify.
> **Audiência:** donos de lojas Shopify novas que receberam o site dela.
> **Modelo:** SaaS single-customer; benefício incluído no pacote da Inês.

## Documentação

| Ficheiro | Quando ler |
|----------|------------|
| [`BRIEF.md`](./BRIEF.md) | Decisões de produto fechadas em entrevista (10 rondas). **Source of truth** para o "porquê" das features. |
| [`PROGRESS.md`](./PROGRESS.md) | Log fase-a-fase do que foi construído + decisões técnicas (gotchas, patterns, etc.). |
| [`SETUP.md`](./SETUP.md) | Setup de contas externas (Clerk, Convex, Bunny.net, Vercel, GitHub). |
| [`CLAUDE.md`](./CLAUDE.md) | Guia para sessões Claude Code que retomam o projecto. |

## Stack

Next.js 16 · React 19 · Tailwind v4 · shadcn/ui · Convex · Clerk ·
Bunny.net Stream · Vercel · Conductor (workspace por feature).

## Estado actual

```
✅ Fase 0  Scaffold       Next.js + Tailwind + shadcn + design tokens
✅ Fase 1  Auth & Roles   Clerk + Convex sync + role guards
✅ Fase 2  Admin CRUD     Vídeos + Tags com formulários completos
✅ Fase 3  Cliente UX     Catálogo + Player + Search + Related
✅ Fase 5+ ...
✅ Fase 9  Deploy + iter  Vercel/Convex prod, Bunny picker, private tags

(Fase 4 Q&A foi construída e removida em 2026-05-14 — ver PROGRESS.md.)
```

Detalhe completo em [PROGRESS.md](./PROGRESS.md).

## Correr localmente

```bash
# 1. Instalar deps (uma vez)
npm install

# 2. Configurar env (uma vez)
cp .env.example .env.local
# Editar .env.local com valores de Clerk, Convex, Bunny — ver SETUP.md

# 3. Bootstrap do Convex (uma vez por máquina)
npx convex dev   # cria _generated/, push do schema; manter aberto

# 4. Em terminal separado: Next.js
npm run dev      # http://localhost:3000
```

## Estrutura

Ver [CLAUDE.md → Estrutura de pastas](./CLAUDE.md#estrutura-de-pastas).

## Comandos comuns

```bash
npm run dev                  # Next.js dev server
npm run build                # production build (corre TS check)
npm run lint                 # ESLint

npx convex dev               # Convex sync (manter aberto durante dev)
npx convex dashboard         # painel local Convex
npx convex env list          # env vars do deployment

npx shadcn@latest add <component> -c $(pwd) --yes   # adicionar componente
```

## Branding

Identidade visual da Inês Morais (extraída de "Falta aqui a sua marca!"):

- **Cor signature:** lime/yellow neon `#D9F23C` — usar APENAS como destaque
- **Ink:** preto `#0E0E0E` (todo o texto)
- **Fundo:** off-white warm
- **Display:** Anton (heavy uppercase, statement headlines)
- **Body:** Poppins
- **Estética:** neubrutalism — high contrast, hard shadows, statement
  typography, blocos sólidos com cantos moderadamente arredondados

Tokens em [`src/app/globals.css`](./src/app/globals.css).

## Licença

Privado. © Inês Morais.
