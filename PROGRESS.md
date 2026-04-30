# PROGRESS — Log de Construção

> Histórico fase-a-fase do que foi construído. Append-only — não reescrever
> entradas anteriores. Cada fase tem: objectivo, deliverables, decisões
> técnicas chave, e commit hash.

---

## Fase 0 — Scaffold (2026-04-29)

**Commit:** `d82a2fd Scaffold Biblioteca Shopify (Fase 0)`

**Objectivo:** criar a base técnica do projecto, com design tokens da Inês
aplicados, pasta organizada por route groups.

**Deliverables:**
- Next.js 16 (App Router, Turbopack, TypeScript, src/, alias `@/*`)
- Tailwind v4 com `@theme inline` em `src/app/globals.css`
- shadcn/ui inicializado com base radix; 15 componentes core (button, card,
  input, dialog, tabs, badge, dropdown-menu, sheet, sonner, avatar, separator,
  skeleton, textarea, select, label)
- Design tokens Inês:
  - Cor signature `oklch(0.93 0.205 117)` ≈ `#D9F23C` (lime/yellow neon)
  - Anton + Poppins via `next/font/google`
  - Brutalism utilities: `shadow-brutal`, `shadow-brutal-sm`,
    `shadow-brutal-neon`, `highlight-neon`
- Route groups: `(marketing)`, `(auth)`, `app/`, `admin/`
- Convex schema (8 tabelas: users, tags, videos, videoTags, questions,
  questionAttachments, videoViews, settings) com 12 indexes + 1 search index
- `proxy.ts` stub (Next.js 16 convention)
- Documentação: `BRIEF.md`, `SETUP.md`, `.env.example`

**Decisões técnicas chave:**
- Pasta renomeada de `Biblioteca-Shopify` → `biblioteca-shopify` porque
  `npm` rejeita maiúsculas no `package.json` `name`.
- `convex/` excluído do `tsconfig.json` principal; tem o seu próprio
  `convex/tsconfig.json`.
- `convex/_generated/` adicionado ao `.gitignore`.

---

## Fase 1 — Auth & Roles (2026-04-29)

**Commit:** `de6ec5f Fase 1: Auth & Roles (Clerk + Convex)`

**Objectivo:** integrar Clerk + Convex, implementar role guards e helpers
para o resto do projecto.

**Deliverables:**
- `src/proxy.ts`: `clerkMiddleware` com gates para `/app/*` e `/admin/*`.
  Admin route exige `admin` ou `editor` (granular check em layout).
- `src/components/providers.tsx`: `ClerkProvider` + `ConvexProviderWithClerk`
  + `Toaster`.
- `src/components/sync-user.tsx`: lazy upsert via
  `api.users.upsertFromIdentity` quando `useConvexAuth().isAuthenticated`.
- `src/lib/auth.ts`: `requireUser`, `requireStaff`, `requireAdmin`, `getRole`,
  `getDisplayName`.
- `src/app/(auth)/sign-in` e `sign-up`: `<SignIn />`/`<SignUp />` com
  `appearance` custom (Anton, lime accent, brutalism shadows).
- `src/app/admin/layout.tsx`: `requireStaff()` + sidebar filtrada por role
  (editor só vê Dúvidas).
- `src/app/app/layout.tsx`: `requireUser()` + `<UserButton />` da Clerk.
- `convex/users.ts`: `current` query, `upsertFromIdentity` mutation,
  `setRole`, `setActive`, `list` (todas com role checks).

**Decisões técnicas chave:**
- **Sync por lazy upsert** em vez de webhook Clerk→Convex. Mais simples,
  reliable enough para v1. Webhook fica para Fase 5 se for preciso para
  delete sync.
- **Roles via JWT claim** `metadata.role` — não há roundtrip extra para
  Convex em cada request. Helpers fazem o cast e default `"client"`.
- **Layouts protegidos** centralizam o auth gate (DRY); pages individuais
  não precisam de re-checar.
- **String-based mutation reference** inicialmente em `sync-user.tsx`
  (`useMutation("users:upsertFromIdentity" as any)`) para o build passar
  antes de `convex/_generated/` existir. Substituído pela ref tipada após
  bootstrap (commit `5d9d3eb`).

**Pendente:**
- Webhook handler para delete sync (Fase 5 se necessário).
- Clerk publishable + secret keys ainda como placeholder em `.env.local`.

---

## Convex Bootstrap (2026-04-29)

**Commit:** `5d9d3eb Convex deployment bootstrap + typed sync-user`

**Contexto:** user forneceu URLs de Clerk frontend API
(`renewed-werewolf-7.clerk.accounts.dev`) e Convex deployment
(`benevolent-mole-630.eu-west-1.convex.cloud`).

**Deliverables:**
- `npx convex dev --once` corrido → criou deployment local **anonymous**
  (`anonymous-biblioteca-shopify` em `http://127.0.0.1:3210`) porque o CLI
  não estava autenticado.
- Schema pushed (8 tabelas + 12 indexes + search index).
- `CLERK_JWT_ISSUER_DOMAIN` definido no Convex env via `npx convex env set`.
- `convex/_generated/` gerado, com tipos completos do `users` module.
- `sync-user.tsx` migrado de string-based ref para
  `useMutation(api.users.upsertFromIdentity)` tipado.
- `convex/users.ts:upsertFromIdentity`: parens explícitos no nullish
  coalescing para satisfazer ESBuild (`name = identity.name ?? (fallback || undefined)`).

**Decisões técnicas chave:**
- **Anonymous local OK para dev**, mas para produção o user vai precisar de
  `npx convex login` + `npx convex dev` para linkar ao cloud deployment
  (`benevolent-mole-630.eu-west-1.convex.cloud`) que ele forneceu.

---

## Fase 2 — Admin Vídeos & Tags CRUD (2026-04-29)

**Commit:** `16759fe Fase 2: Admin Vídeos & Tags CRUD`

**Objectivo:** dar à Inês o admin completo para gerir conteúdo (vídeos +
categorias).

**Deliverables:**

*Convex backend:*
- `convex/_helpers.ts`: `getCurrentUser`, `getCurrentUserOrThrow`,
  `requireAdmin`, `requireStaff`, `slugify`.
- `convex/tags.ts`: `list`, `getBySlug`, `create`, `update`, `remove`,
  `reorder`. Cascade `videoTags` no `remove`.
- `convex/videos.ts`: `list` (com tags joined M:N), `getById`, `listByTag`,
  `listRelated` (automático mesma tag — decisão 7.A do BRIEF), `getWelcome`,
  `search` (search index full-text), `create`, `update`, `remove` (cascade
  questions + attachments + views), `markView`.

*Admin UI:*
- `/admin/tags`: tabela com order/nome/slug/cor + reorder via setas ↑↓,
  dialog create/edit (slug auto-gerado), delete confirm.
- `/admin/videos`: tabela com thumbnail preview + badges + tags chips.
  Dialog grande com Bunny Video ID, library ID (default do env), título,
  descrição, thumbnail URL (manual paste), tag multi-picker (checkboxes),
  switches publicado/welcome.

*Stack adicional:*
- `zod` + `react-hook-form` + `@hookform/resolvers` para forms.
- shadcn `Form` (criado manualmente — CLI silenciosamente falhou),
  `Checkbox`, `Switch`, `AlertDialog`, `Table`.

**Decisões técnicas chave:**
- **Welcome video único**: marcar novo `isWelcome: true` desmarca anteriores
  automaticamente em `videos.create` e `videos.update`. Lógica server-side
  (não client) para evitar race conditions.
- **Cascade delete em `videos.remove`**: apaga `videoTags`, `questions`
  (com seus `questionAttachments`), e `videoViews` antes de eliminar o
  vídeo. Não toca no Bunny.net (intencional — backup natural).
- **Multi-tag M:N via tabela `videoTags`** com triple index
  (`by_video`, `by_tag`, `by_video_tag`). `videos.update` com `tagIds`
  faz delete-then-insert (não diff incremental — simpler, suficiente para
  v1 com poucos vídeos).
- **Forms sem `zod.default()`**: documentado em CLAUDE.md (gotcha #10).
  Defaults vão em `useForm({ defaultValues: ... })`.
- **shadcn CLI requer `-c <root>`**: documentado (gotcha #2). Sem isto
  o CLI confunde-se com `convex/`.

**Pendente:**
- Bunny.net thumbnail fetcher (server action que vai à API do Bunny obter
  metadata por Video ID). Ficou para v2 — manual paste é suficiente.

---

## Fase 3 — Cliente: Catálogo & Player (2026-04-29)

**Commit:** `feb14e5 Fase 3: Cliente Catálogo & Player`

**Objectivo:** fechar o ciclo "ver vídeos" do lado do cliente — homepage,
listagens por categoria, player, search.

**Deliverables:**

*Componentes partilhados:*
- `src/components/video-card.tsx`: card reutilizável (thumbnail + título
  Anton + tag chips + hover lift/shadow).
- `src/components/bunny-player.tsx`: iframe wrapper para
  `iframe.mediadelivery.net/embed/{lib}/{video}` com aspect-video +
  brutalism shadow.

*Páginas cliente (todas reactivas via `useQuery`):*
- `/app`: welcome video card de `api.videos.getWelcome` (com fallback se
  não houver) + grelha de categorias de `api.tags.list` (cor opcional
  aplicada).
- `/app/tag/[slug]`: lookup `tags.getBySlug` → `videos.listByTag` → grelha
  de `VideoCard`s.
- `/app/video/[id]`: `BunnyPlayer` + título + tags clicáveis + Tabs
  (Descrição / Dúvidas-placeholder Fase 4) + secção "Vídeos relacionados".
  `markView` corre on mount.
- `/app/search`: input com debounce 250ms → `api.videos.search`.

**Decisões técnicas chave:**
- **Pages = thin server wrappers** que delegam para client component em
  `_components/`. Server faz auth gate (já no layout), client faz data
  fetching com `useQuery`.
- **Skeletons em todos os loading states** (consistência visual).
- **Empty states amigáveis** em vez de erro técnico (ex: "A Inês ainda
  não criou categorias").
- **Bunny iframe URL pattern**: documentado em
  `src/components/bunny-player.tsx`. Aspect-video CSS lock para evitar
  layout shift.
- **`markView` é fire-and-forget** — falha silenciosa porque tracking
  não é crítico.
- **Search com debounce 250ms** — sweet spot entre responsividade e
  evitar queries excessivas. Skip enquanto query vazia.

**Pendente:**
- Tab "Dúvidas" tem placeholder; implementação real na Fase 4.
- Welcome video assume conteúdo já existe — Inês vai gravar e publicar
  manualmente em `/admin/videos` com `isWelcome: true`.

---

## Próximos passos

### Fase 4 — Q&A com Tiptap (próxima)

**Objectivo:** activar a tab "Dúvidas" no player. Cliente abre dúvida com
Tiptap editor (texto + screenshots), Inês/equipa responde com Tiptap
também. One-shot (sem threading), zero email notifications, badges in-app.

**Plano:**
1. Convex: `convex/questions.ts` (create, listByVideo, listOpenForAdmin,
   answer, resolve) + `questionAttachments` integration com
   `ctx.storage.generateUploadUrl()`.
2. Componente Tiptap: `src/components/tiptap-editor.tsx` com extensões
   StarterKit + Image + Placeholder. Read-only mode para mostrar resposta.
3. Upload de imagens: action serverless do Convex que recebe upload URL,
   cliente faz POST, depois grava `questionAttachments` row com
   `storageId`.
4. Tab Dúvidas no player: lista dúvidas abertas pelo user actual, form
   para nova dúvida, mostrar respostas.
5. `/admin/duvidas`: inbox com filter `status: "open"`, ordenar por mais
   recente. Ao clicar, abrir página dedicada com dúvida + form de
   resposta.
6. Badges: contadores de dúvidas abertas no admin sidebar e respostas
   novas no app sidebar.

**Schema já preparado** em `convex/schema.ts`:
- `questions`: `videoId`, `askedBy`, `questionContent` (Tiptap JSON
  serialized), `answeredBy`, `answerContent`, `status` (open/answered/
  resolved).
- `questionAttachments`: `questionId`, `storageId`, `filename`, `isAnswer`.

### Fase 5+ — ver [BRIEF.md](./BRIEF.md) §6

---

## Setup pendente do user (não-bloqueante)

- [ ] **Clerk dashboard:** copiar `Publishable key` + `Secret key` para
      `.env.local` (substituir `pk_test_REPLACE_ME` e `sk_test_REPLACE_ME`).
- [ ] **Clerk JWT template `convex`** já criado — verificar issuer URL
      bate com `CLERK_JWT_ISSUER_DOMAIN` no `.env.local`.
- [ ] **Clerk Sessions → Customize session token** adicionar claim:
      `{ "metadata": "{{user.public_metadata}}" }`.
- [ ] **Clerk user metadata** definir o teu user (André) como `admin`:
      `Users → <user> → Public metadata → { "role": "admin" }`.
- [ ] **Convex login + cloud deployment** (opcional — para deploy real):
      `npx convex logout && npx convex login && npx convex dev` para
      linkar ao `benevolent-mole-630.eu-west-1.convex.cloud`. Depois
      `npx convex env set CLERK_JWT_ISSUER_DOMAIN <issuer>` no novo
      deployment.
- [ ] **Bunny.net** account + Stream library + API key para `.env.local`.
- [ ] **GitHub repo** + `git push -u origin main`.
- [ ] **Vercel project** linkado.
