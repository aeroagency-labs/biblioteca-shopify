# CLAUDE.md

> Guia para sessões Claude Code que retomam este projecto.
> Lê este ficheiro **antes** de tocar em qualquer código.

@AGENTS.md

## O projecto numa frase

**Biblioteca Shopify** — SaaS de vídeo-formação para clientes da agência da
Inês Morais (Shopify Partner). Donos de lojas Shopify novas têm acesso
vitalício a uma biblioteca de vídeos curtos sobre como gerir o backoffice.

Documentação chave (ler na primeira sessão):

| Ficheiro | Conteúdo |
|----------|----------|
| [`BRIEF.md`](./BRIEF.md) | Decisões de produto fechadas em entrevista de 10 rondas. **Não alterar sem perguntar.** |
| [`PROGRESS.md`](./PROGRESS.md) | Log fase-a-fase do que foi construído + decisões técnicas |
| [`SETUP.md`](./SETUP.md) | Setup de contas externas (Clerk, Convex, Bunny, Vercel, GitHub) |
| [`README.md`](./README.md) | Orientação inicial para humanos |

## Stack

```
Next.js 16  ─── App Router, Turbopack, Cache Components
React 19    ─── Server + Client components
TypeScript  ─── strict
Tailwind v4 ─── CSS-first config via @theme inline
shadcn/ui   ─── radix-based components
Tiptap      ─── rich text editor (usado SÓ no separador "Dúvidas")
Convex      ─── DB reactiva + File Storage + crons
Clerk       ─── auth + roles via metadata
Bunny Stream─── hosting de vídeo + CDN
Vercel      ─── deploy
```

## Estado actual

Última fase concluída: **Fase 9 — Deploy + iterações pós-MVP**.
**Em produção** (Vercel + Convex `ideal-giraffe-833`).

Ver detalhe em [PROGRESS.md](./PROGRESS.md). Roadmap completo:

```
✅ Fase 0  Scaffold       Next.js + Tailwind + shadcn + design tokens
✅ Fase 1  Auth & Roles   Clerk + Convex sync + role guards
✅ Fase 2  Admin CRUD     Vídeos + Tags
✅ Fase 3  Cliente UX     Catálogo + Player + Search + Related
✅ Fase 4  Q&A            Tiptap + dúvidas + anexos + badges
✅ Fase 5  Clientes admin Convidar/listar/desactivar via Clerk SDK
✅ Fase 6  Analytics+Settings  Cards, top tables, branding, equipa, notice
✅ Fase 7  Landing pública  Hero, secções, FAQ, sitemap, robots, OG image
✅ Fase 8  Polish          Mobile admin, loading/error, a11y, padding
✅ Fase 9  Deploy + iter   Vercel/Convex prod, Bunny picker, private
                            tags, welcome embed, dúvidas gerais
```

Próximas pedras: Inês grava welcome video + 5-10 vídeos iniciais,
domínio definitivo, testimonials reais, Lighthouse audit.

## Features pós-MVP (Fase 9)

- **Bunny picker** em `/admin/videos` — lista vídeos da library Bunny
  via `convex/bunny.ts:listLibraryVideos` (action Node), cards reactivos
  com badges Publicado/Rascunho + tags + ★ Boas-vindas
- **Categorias privadas** — `tags.isPrivate` + `tags.allowedUserIds`.
  Helpers `isTagVisibleTo` e `isVideoVisibleTo` em `_helpers.ts`.
  Vídeos só visíveis a clientes autorizados
- **Welcome video embedded** — `<BunnyPlayer />` directo no card da
  home cliente
- **Dúvidas gerais** — `questions.videoId` opcional. Nova query
  `listGeneral`. `QuestionThread` aceita `videoId?` — sem ele faz
  thread geral. Secção dedicada na home cliente

## Como retomar

1. **Ler [BRIEF.md](./BRIEF.md)** para perceber as decisões de produto.
2. **Ler [PROGRESS.md](./PROGRESS.md)** para perceber o que já está feito e
   as decisões técnicas tomadas (incluindo gotchas).
3. Confirmar que o setup local está vivo:
   ```bash
   cd /Users/andrebarbosa/biblioteca-shopify
   npm install                  # se vier de outra máquina
   npx convex dev               # bootstrap do _generated/ + deployment
   npm run dev                  # arranca Next.js em :3000
   ```
4. **Perguntar ao user** qual fase quer continuar ou se quer mudar prioridades.

## Estrutura de pastas

```
biblioteca-shopify/
├── BRIEF.md                # decisões de produto (NÃO mudar sem aprovação)
├── PROGRESS.md             # log do que foi construído
├── SETUP.md                # setup de contas externas
├── CLAUDE.md               # este ficheiro
├── AGENTS.md               # auto-gerado: avisa sobre Next.js 16 breaking changes
├── README.md               # orientação inicial humana
├── .env.example            # template — copiar para .env.local
├── .env.local              # local dev secrets (gitignored)
├── components.json         # shadcn config
├── convex/
│   ├── schema.ts           # 8 tabelas + indexes + search index
│   ├── auth.config.ts      # JWT issuer config (Clerk)
│   ├── _helpers.ts         # role checks + slugify
│   ├── users.ts            # current, upsertFromIdentity, setRole, setActive, list
│   ├── tags.ts             # CRUD + reorder
│   ├── videos.ts           # CRUD + search + listRelated + markView + cascade delete
│   ├── tsconfig.json       # tsconfig dedicado para código Convex
│   └── _generated/         # gitignored — gerado por `npx convex dev`
└── src/
    ├── proxy.ts            # Next.js 16 proxy (era middleware.ts)
    ├── lib/
    │   ├── auth.ts         # requireUser/Staff/Admin server helpers
    │   └── utils.ts        # cn() para className merge
    ├── components/
    │   ├── providers.tsx   # ClerkProvider + ConvexProviderWithClerk + Toaster
    │   ├── sync-user.tsx   # lazy upsert via api.users.upsertFromIdentity
    │   ├── video-card.tsx  # card reutilizável
    │   ├── bunny-player.tsx# iframe wrapper
    │   └── ui/             # shadcn components
    └── app/
        ├── layout.tsx      # root: fonts (Anton + Poppins) + Providers
        ├── globals.css     # design tokens + brutalism utilities
        ├── (marketing)/    # rotas públicas: /, /sobre, /faq
        ├── (auth)/         # /sign-in, /sign-up (Clerk components)
        ├── app/            # cliente authenticated
        │   ├── layout.tsx          # requireUser + UserButton
        │   ├── page.tsx → _components/client-home.tsx
        │   ├── tag/[slug]/         # listing por categoria
        │   ├── video/[id]/         # player + tabs + related
        │   ├── search/             # search com debounce
        │   └── conta/
        └── admin/          # admin (admin OR editor; editor só vê Dúvidas)
            ├── layout.tsx          # requireStaff + sidebar filtra por role
            ├── tags/_components/   # CRUD UI
            ├── videos/_components/ # CRUD UI
            └── (outras pages stub)
```

## Convenções

### Auth & data flow

- **Server components fazem auth gates** (`requireUser`/`requireStaff`/`requireAdmin`
  em `src/lib/auth.ts`). Layouts `/app` e `/admin` aplicam o gate.
- **Client components fazem data fetching** com `useQuery`/`useMutation` do
  Convex. As páginas em `/app/*` e `/admin/*` são thin server wrappers que
  delegam para um client component em `_components/`.
- **Roles vêm do JWT claim** `sessionClaims.metadata.role`. Os helpers
  fazem o cast e default para `"client"`.
- **Lazy upsert**: `SyncUser` corre `api.users.upsertFromIdentity` no client
  assim que `useConvexAuth().isAuthenticated`. Não há webhook Clerk→Convex
  na v1 (a sync acontece a pedido).

### File naming

- Pages e route folders: kebab-case (`/admin/videos`, `[slug]`).
- Componentes: PascalCase (`<VideoCard>`, `<BunnyPlayer>`).
- Componentes locais a uma rota vivem em `_components/` (underscore prefix
  evita-os de virarem rotas).
- Convex modules: lowercase noun (`users.ts`, `videos.ts`).

### Forms

- `react-hook-form` + `zod` + shadcn `Form`.
- **Não usar `.default()` no zod schema** — causa `Resolver` type mismatch.
  Provide defaults em `defaultValues` do `useForm`.

### Convex queries

- Roles checks no servidor: usar `requireAdmin`/`requireStaff` de
  `convex/_helpers.ts`. Queries que devolvem dados parciais a clientes
  fazem soft check (devolvem `[]` ou `null` em vez de throw).
- Indexes obrigatórios para qualquer query — sem `.filter()` em campos
  não-indexados.
- M:N relações via tabela auxiliar (ex: `videoTags`). Joins hand-rolled
  em queries que pré-resolvem (ex: `videos.list` retorna vídeos com tags).

### Design system

- Cor signature: `--neon` `oklch(0.93 0.205 117)` ≈ `#D9F23C`. Usar **só
  como destaque**, nunca para texto longo.
- Ink: `--ink` (preto). Background: warm off-white.
- Display font: **Anton** (heavy uppercase). Body: **Poppins**.
- Utilities brutalismo:
  - `shadow-brutal` (4px hard shadow ink)
  - `shadow-brutal-sm` (2px)
  - `shadow-brutal-neon` (neon shadow)
  - `highlight-neon` (highlighter Inês marker)
  - `font-display` (Anton via CSS var)
- Cantos arredondados moderados (`--radius: 0.5rem`), borders 2px, hover
  pattern: `hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none`
  (botão "carrega" para dentro).

## Gotchas conhecidas

1. **npm não aceita maiúsculas no `name`** do `package.json` → pasta tem
   de ser kebab-case lowercase. (Razão da rename de `Biblioteca-Shopify`
   para `biblioteca-shopify` no início.)

2. **shadcn CLI confunde-se com a pasta `convex/`** porque vê outro
   "projecto" lá dentro. Sempre passar `-c /path/to/project/root` ao
   correr `npx shadcn@latest add ...`.

3. **shadcn `add form` falha silenciosamente** (CLI sai sem mensagem).
   Está adicionado manualmente em `src/components/ui/form.tsx` — não
   apagar nem tentar reinstalar.

4. **Next.js 16 renomeou `middleware.ts` → `proxy.ts`**. Está em
   `src/proxy.ts`. O nome da função interna ainda pode ser `middleware`
   ou `proxy`, ambos funcionam; usamos `proxy` para consistência.

5. **Tailwind v4 é CSS-first** — não há `tailwind.config.ts`. Toda a
   configuração de tokens vive em `src/app/globals.css` via
   `@theme inline { ... }`.

6. **Convex `_generated/` é committed ao repo** (não gitignored como o
   default Convex). Razão: garante builds CI repetíveis sem dependência
   de `convex deploy` no Vercel (que falhou silenciosamente por questões
   de deploy key + Vercel preview env). Trade-off: é preciso commitar
   regenerados quando o schema muda. Workflow: `npx convex dev` regenera,
   `git add convex/_generated/ && git commit`. Para deploy do Convex
   (push schema/funções para cloud) usar `npm run build:with-convex-deploy`
   ou `npx convex deploy` directamente.

7. **Convex deployment está em modo "anonymous local"** (`127.0.0.1:3210`)
   nesta máquina porque o user nunca correu `npx convex login`. Para
   usar o cloud (`benevolent-mole-630.eu-west-1.convex.cloud`):
   ```bash
   npx convex logout && npx convex login && npx convex dev
   ```
   Depois `npx convex env set CLERK_JWT_ISSUER_DOMAIN <issuer>`
   no NOVO deployment.

8. **`CLERK_JWT_ISSUER_DOMAIN` tem de ser definido em DOIS sítios**:
   no `.env.local` (para a app local ler) E no Convex deployment
   environment (`npx convex env set ...`) para o `auth.config.ts`
   funcionar dentro do Convex.

9. **Roles têm de aparecer no JWT**. No Clerk dashboard:
   `Sessions → Customize session token → Claims` adicionar:
   ```json
   { "metadata": "{{user.public_metadata}}" }
   ```
   E em `Users → <user> → Public metadata` definir:
   `{ "role": "admin" }` (ou `"editor"`).

10. **zod `.default()` quebra o resolver** do `react-hook-form` em strict
    TypeScript. Sempre que uses `defaultValues` no `useForm`, faz o schema
    com fields obrigatórios (sem `.default()`) e providencia o default
    apenas no `defaultValues`.

11. **Tags precisam de existir antes de criar vídeos** — o video form
    tem o tag picker condicional. Mostra mensagem amigável se não houver
    tags. (UX decisão: criar vídeos sem tags está bloqueado.)

12. **Welcome video é único** — marcar `isWelcome: true` num vídeo
    desmarca automaticamente os anteriores. Lógica está em
    `convex/videos.ts:create` e `:update`.

## Comandos comuns

```bash
# Desenvolvimento
npm run dev                  # Next.js dev server (:3000)
npx convex dev               # mantém Convex sincronizado (terminal separado)

# Build / type-check
npm run build                # production build (corre TS check)
cd convex && npx tsc --noEmit -p .   # type-check só Convex

# Convex helpers
npx convex env set <KEY> <VALUE>     # env vars do deployment
npx convex env list
npx convex dashboard                  # abre painel local
npx convex run <module>:<function>   # executar function de CLI

# Shadcn
npx shadcn@latest add <component> -c /Users/andrebarbosa/biblioteca-shopify --yes

# Git
git log --oneline -10        # ver histórico das fases
```

## Como adicionar nova funcionalidade

1. **Schema**: adicionar tabela/index em `convex/schema.ts`. `npx convex dev`
   regenera tipos.
2. **Backend**: criar `convex/<module>.ts` com queries/mutations. Aplicar
   role check com helpers de `_helpers.ts`.
3. **Server-side gate**: se for página protegida, `requireUser`/`Staff`/`Admin`
   no layout ou page.
4. **UI**: client component em `_components/` que usa `useQuery`/`useMutation`.
5. **Build check**: `npm run build` antes de commit.
6. **Commit**: mensagem descreve fase + deliverables, com Co-Authored-By line.

## Princípios de produto (de [BRIEF.md](./BRIEF.md))

- **1 conta por cliente** — sem multi-user; o dono partilha credenciais.
- **Inês convida manualmente** — sem self-signup público.
- **Catálogo plano com tags** — não há cursos/módulos sequenciais.
- **Q&A in-app puro** — zero notificações por email; depende de badges.
- **PT only** — sem i18n.
- **Apenas Bunny IDs guardados** — upload manual no painel Bunny pela Inês.
- **Vídeos relacionados são automáticos** — mesma tag, sem curadoria.
- **Welcome video destacado** — único, na homepage do cliente.

<!-- convex-ai-start -->
This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read `convex/_generated/ai/guidelines.md` first** for important guidelines on how to correctly use Convex APIs and patterns. The file contains rules that override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running `npx convex ai-files install`.
<!-- convex-ai-end -->
