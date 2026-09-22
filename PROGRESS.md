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

## Fase 4 — Q&A com Tiptap (2026-05-05)

**Objectivo:** activar a tab "Dúvidas" no player. Cliente abre dúvida com
Tiptap (texto + screenshots), Inês/equipa responde com Tiptap, ciclo fecha
em "resolved". Zero notificações por email — só badges in-app.

**Deliverables:**

*Convex backend:*
- `convex/questions.ts` — `listByVideo`, `listOpenForStaff` (com filtro
  open/answered/resolved/all), `getById`, `listMine`, `create`, `answer`,
  `resolve`, `remove`, `generateUploadUrl`, `unreadCount`, `countByVideo`.
- Cliente vê apenas as suas próprias dúvidas; staff vê todas.
- Anexos via `ctx.storage.generateUploadUrl()` + `questionAttachments` row.

*Componentes partilhados:*
- `src/components/tiptap-editor.tsx` — `<TiptapEditor>` (editable, toolbar
  brand-styled, image upload integrado) + `<TiptapReadOnly>` (render JSON).
  StarterKit + Image + Placeholder. Imperative handle (`flush`/`reset`)
  para o pai obter o conteúdo serializado + lista de anexos.
- `src/components/question-thread.tsx` — usado no player do cliente.
- `src/components/admin-nav-badge.tsx` — badge reactivo no sidebar admin.
- `src/components/client-questions-link.tsx` — link/badge no header cliente.

*Cliente:*
- `/app/video/[id]` — tab "Dúvidas" agora reactiva: lista, novo form, badges
  de contagem.
- `/app/conta` — vista pessoal das próprias dúvidas, ordenadas com
  "respostas novas" no topo.

*Admin:*
- `/admin/duvidas` — inbox com filtros por estado, lista a thumbnail-snippet
  por dúvida, link para detalhe.
- `/admin/duvidas/[id]` — detalhe da dúvida com TiptapReadOnly da pergunta,
  formulário de resposta com TiptapEditor + anexos, botões de fecho/apagar.
- Sidebar admin: badge a mostrar contagem de dúvidas em aberto.

**Decisões técnicas chave:**
- **Conteúdo Tiptap como JSON serializado** (string) em Convex, não como
  schema validado. Flexibilidade total se um dia adicionarmos extensões.
- **Imagens via Convex File Storage**, não Bunny — Bunny só serve vídeo.
  Cliente faz upload directo ao URL pré-assinado, depois grava `storageId`
  em `questionAttachments`. URLs de leitura resolvidos server-side em
  `loadAttachments` (não persistir URL — pode expirar).
- **`useImperativeHandle`** no `TiptapEditor` para evitar mutação de ref
  durante o render (anti-pattern). Pai chama `editorRef.current.flush()`
  no submit para obter `{ content, attachments }`.
- **Status workflow:** `open` (criada) → `answered` (staff respondeu) →
  `resolved` (fechada por staff ou autor). Sem threading — uma resposta
  por dúvida (decisão BRIEF 8A.i).
- **Badges são reactivos via `useQuery(api.questions.unreadCount)`** —
  staff vê dúvidas em aberto, cliente vê respostas novas. Mesma query,
  semântica diferente baseada no `user.role`.
- **Snippet em listas** usa parser local de Tiptap JSON (`extractTextSnippet`)
  para evitar montar editores read-only em listagens longas.
- **Cliente não pode abrir dúvida em vídeos não publicados** — guardrail
  na mutation `create`. Staff pode (para teste interno).
- **`remove` mutation apaga os ficheiros do storage** (`ctx.storage.delete`)
  antes de apagar as rows — evita órfãos. `videos.remove` cascade já
  apagava as rows, mas faltava limpar o storage; ficou para iteração
  futura (decisão: dúvidas órfãs raras vs. complexidade).

**Pendente / decisões adiadas:**
- Notificação à Inês de nova dúvida — adiada (decisão BRIEF 9A.i: zero
  notificações). Se aparecer fricção real, abrir webhook a Slack ou email
  num futuro.
- Markdown export das dúvidas — não pedido.

---

## Fase 5 — Clientes (admin) (2026-05-05)

**Objectivo:** dar à Inês UI completa para convidar clientes, ver actividade,
e desactivar/reactivar acessos. Convites enviados via Clerk Backend SDK.

**Deliverables:**

*Convex:*
- `convex/usersAdmin.ts` (com `"use node"`) — actions que tocam Clerk:
  - `invite(email, role?)` — `clerk.invitations.createInvitation`. Role
    vai em `publicMetadata.role`; quando o user aceita e faz login, o JWT
    inclui o claim e o `upsertFromIdentity` cria a row.
  - `listClientsAwaitingActivation()` — fetch on-demand de convites
    pendentes/expirados e contas Clerk ainda sem row no Convex.
  - `deleteUnactivatedClient()` — elimina no Clerk uma conta cliente que
    ainda não chegou a sincronizar.
  - `revokeInvitation(id)`.
- `convex/users.ts`:
  - `listClientsWithActivity` — clientes (role=client) com `viewsLast30d`,
    `totalViews`, `openQuestions` pré-computados.
  - `listStaff` — admin/editor (já agora, para Fase 6 / equipa).

*Admin UI (`/admin/clientes`):*
- Tabela com Cliente (nome+email), última visita relativa, vistas (30d /
  total), dúvidas em aberto, estado, acção de desactivar/reactivar com
  alert dialog.
- Dialog "Convidar cliente" com email validado por zod, exibe link directo
  caso o email automático falhe (copy to clipboard).
- Secção "Por activar" — load on-demand (consulta Clerk), elimina contas
  ainda não sincronizadas e revoga convites pendentes ou expirados, com
  update local depois de cada acção.

**Decisões técnicas chave:**
- **Sem pre-create da row local** — confiamos no `upsertFromIdentity` do
  lazy sync para criar a row quando o cliente faz login pela primeira vez.
  Mais simples, evita drift.
- **Role passado via `publicMetadata`** no momento do convite, não depois.
  Inês pode promover um cliente a editor mais tarde via `users.setRole`.
- **Action vs mutation:** Clerk SDK precisa de Node runtime → action com
  `"use node"`. Auth check via `ctx.runQuery(api.users.current)` (auth é
  propagada).
- **Pending invitations live no Clerk** — não duplicámos em Convex. Trade-off:
  a lista não é reactiva; carrega-se sob demanda. Vantagem: source of truth
  é único. Para volumes pequenos (1 Inês a convidar), aceitável.
- **`ctx: ActionCtx` em vez de assinatura à mão** — evita os erros de
  contravariância do `runQuery` typing (lição apreendida ao primeiro build).

**Pendente / decisões adiadas:**
- **Webhook handler `clerk.user.deleted`** (em `src/app/api/webhooks/clerk/`)
  — adiado porque o caso de uso é raro: Inês pode desactivar via UI.
  Se um user for apagado directamente no Clerk dashboard, a row local fica
  órfã (sem Clerk session) mas inerte. Aceitável para v1.
- **Email reminders** de convites não aceites — fora do scope.
- **Bulk invite** (paste lista de emails) — fora do scope, esperar uso real.

**Setup pendente do user (para a action funcionar):**
- `npx convex env set CLERK_SECRET_KEY sk_test_xxx` — sem isto, a action
  `invite` lança erro explícito ao primeiro convite.
- `npx convex env set SITE_URL https://biblioteca-shopify.vercel.app` —
  redirect URL para o link de aceitação. Default é `localhost:3000/sign-in`.

---

## Fase 6 — Analytics + Settings + Equipa (2026-05-05)

**Objectivo:** dar à Inês visibilidade do que está a funcionar, controlo
sobre branding/avisos, e UI para gerir a equipa de editores.

**Deliverables:**

*Convex:*
- `convex/analytics.ts` — `summary` (cards: vistas 7d, dúvidas a fechar,
  clientes activos 7d, vídeos publicados, total clientes), `topVideos`,
  `videosWithOpenQuestions`, `recentlyActiveClients`. Todas admin-only soft
  (devolvem shapes vazios para não-admin).
- `convex/settings.ts` — key/value generic store: `get`, `getMany`, `set`,
  `remove`. Read aberto a authenticated; write admin-only.

*Admin UI:*
- `/admin/analytics` — 4 stat cards + 3 cards-tabela (top vídeos, vídeos
  com mais dúvidas, clientes mais activos 30d). Sem charts em v1 (decisão:
  números crus suficientes para 1 admin a operar a plataforma).
- `/admin/configuracoes` — secções:
  - Vídeo de boas-vindas: Select sobre vídeos publicados, integra com
    `videos.update` (a lógica de unique-welcome já existe na mutation).
  - Branding: cor de destaque (CSS livre) + tagline.
  - Aviso global: textarea que publica/limpa banner global a clientes.
- `/admin/equipa` — tabela com admin/editor, badge de role, promover
  (editor→admin) ou despromover (admin→editor), desactivar/reactivar.
  Dialog "Convidar editor" reutiliza `usersAdmin.invite` com `role: "editor"`.

*Cliente:*
- `src/components/notice-banner.tsx` — banner reactivo no `/app` layout
  que mostra `app.notice` quando definido. Sticky neon strip.

**Decisões técnicas chave:**
- **Sem charts em v1.** Stat cards + tables são suficientes para Inês
  detectar sinal. Bibliotecas de charts adicionam bundle weight para
  pouco valor a 1 admin / 30 vídeos. Reabrir se houver pedido real.
- **Settings como key/value flexível** (`v.any()`) — evita migrações
  cada vez que adicionamos uma config nova. Read query é authenticated
  (não pública) porque os clientes precisam de ver branding/notice.
- **Welcome video gerido em duas peças**: a fonte de verdade é o flag
  `isWelcome` em `videos`, e a UI de configurações é só um atalho que
  faz `videos.update`. Toda a lógica de "marcar este desmarca os outros"
  já vivia no mutation.
- **Notice banner usa `useQuery(settings.get)`** — reactivo. Se a Inês
  publicar um aviso, todos os clientes online vêem em < 1s.
- **Promote/demote** usa `users.setRole` que já existia desde Fase 1.
  O único cuidado: o role só muda no Convex; o JWT do user só reflecte
  após reload (Clerk metadata é a fonte). Documentado no AlertDialog.

**Pendente / decisões adiadas:**
- **Logo upload** (Convex File Storage) — adiado. Inês usa o logo embutido
  no header por agora (`BIBLIOTECA<span>SHOPIFY</span>`). Se um dia quiser
  branding completo, adicionar como `brand.logoUrl`.
- **Charts** — adiados.
- **Sparklines de vistas por dia** — adiados; precisa de timeseries
  agregado, e os dados ainda são pequenos.
- **Sync de role com Clerk metadata** — quando Inês promove um editor,
  o role local muda mas o Clerk metadata fica desactualizado. Em prática
  pouco importante (auth gate é por JWT) mas é tecnicamente inconsistente.
  Resolver com webhook bidireccional numa futura fase de polish.

---

## Fase 7 — Landing pública (2026-05-05)

**Objectivo:** transformar a landing minimal em página de marketing rica
(decisão BRIEF 9B.iii) — pública mesmo sem self-signup, prepara terreno
para SEO e para o caso da Inês querer abrir parcialmente o acesso.

**Deliverables:**

*Landing (`/`):*
- Hero refeito com mockup estático do app (player + thumbnails + dúvida
  com resposta da Inês), badge inicial, 4 reasons-to-trust em rodapé.
- Secção "Como funciona" — 3 passos visuais.
- Secção "O que vais aprender" — 6 cards com ícones (Produtos, Banners,
  Apps, Pagamentos, SEO, Dúvidas em direto). Hover interactivo.
- Secção "Para quem é isto" — par de cards yes/no honestos para qualificar
  visitantes (evita expectativas erradas, decisão de produto da Inês).
- Testimonials em bento (1 destaque + 3 secundários). Conteúdo placeholder
  realista — Inês substitui pelos seus.
- CTA final em card preto com neon — manda para `/sign-in` ou email.
- JSON-LD `EducationalOrganization` inline.

*Sobre (`/sobre`):*
- Hero de mission, 3 secções (Porque existe / Princípios / As dúvidas mudam
  tudo), bio curta da Inês com link para `inesmorais.pt`.

*FAQ (`/faq`):*
- 10 perguntas reais sobre acesso, conteúdo, dúvidas, suporte, cancelamento.
- Accordion shadcn (instalado nesta fase).
- JSON-LD `FAQPage` para rich results no Google.

*Layout marketing:*
- Header sticky com backdrop blur, nav simplificado em mobile.
- Footer rico (4 colunas com links, copyright, language pill).

*SEO infra (Next.js conventions):*
- `src/app/sitemap.ts` — gera `/sitemap.xml` com 3 URLs públicas.
- `src/app/robots.ts` — disallow `/admin`, `/app`, `/api`; sitemap hint.
- `src/app/opengraph-image.tsx` — OG image dinâmica via `next/og` (edge
  runtime, 1200×630, design tokens da Inês).
- `src/app/layout.tsx` — metadata enriquecida: keywords, openGraph,
  twitter, robots, canonical, `metadataBase` from `NEXT_PUBLIC_SITE_URL`.

**Decisões técnicas chave:**
- **Mockup estático em vez de screenshot real** — o app ainda não tem
  conteúdo da Inês, e screenshots reais ficavam vazios. Mockup composto
  com componentes evoca a UI sem prometer conteúdo que não existe.
- **Testimonials hardcoded como placeholders** — design pronto, conteúdo
  a swap quando Inês recolher. Não vale criar tabela em Convex para isto;
  é landing copy, não dados.
- **Sem motion library** — animações via Tailwind transitions e o hover
  pattern existente. Adicionar Framer Motion seria 50KB+ de bundle para
  benefício marginal numa landing one-pager.
- **OG image em edge runtime** — gera-se on-demand, partilhável em redes
  sociais. Não persiste no repo. Tradeoff: cada partilha gera um hit no
  edge, mas é bem mais flexível do que SVG estático.
- **JSON-LD inline em script tags** com `dangerouslySetInnerHTML` —
  pattern reconhecido pelo Google. EducationalOrganization na home,
  FAQPage no /faq.
- **Sitemap não inclui rotas privadas** (`/app/*`, `/admin/*`). Robots
  reforça com `disallow`. Clerk middleware já bloqueia, mas declarar é
  bom para crawl budget.

**Pendente / decisões adiadas:**
- **Recolher e substituir testimonials reais** com a Inês.
- **Imagem real de hero** — quando o welcome video estiver gravado, fazer
  screenshot e substituir o mockup.
- **Marketing tracking** (GA4, Hotjar) — adiado. Audiência é por convite,
  funil interno; tracking público faz pouco sentido até abrir.
- **Bilingue PT/EN** — fora do scope. Decisão BRIEF: PT-only.
- **Blog / changelog** — futuro, se a Inês quiser publicar updates de
  conteúdo.

**Setup pendente do user:**
- `NEXT_PUBLIC_SITE_URL` no `.env.local` e em produção (default
  `https://biblioteca-shopify.vercel.app`). Afecta `metadataBase`,
  sitemap, robots e canonical URLs. Sem isto, links absolutos em OG
  apontam para o default.

---

## Fase 8 — Polish (2026-05-05)

**Objectivo:** preparar a app para uso real — mobile responsivo no admin,
loading/error states, acessibilidade e empty states robustos. O welcome
video real fica para a Inês gravar quando estiver pronto.

**Deliverables:**

*Mobile admin:*
- `src/components/admin-sidebar.tsx` — extrai sidebar para client component
  com versão desktop fixa e mobile via `Sheet` shadcn (hamburger no header).
  Highlight da rota activa via `usePathname` e `aria-current`.
- `/admin/layout.tsx` simplificado — usa os componentes novos, padding
  responsivo (`px-4 py-6 md:px-8 md:py-8`).

*Loading + error:*
- `src/app/loading.tsx` — fallback global com spinner.
- `src/app/error.tsx` — root error boundary com `reset()`, link de email
  para a Inês, error digest visível para debug.
- `src/app/not-found.tsx` — 404 brand-styled.
- `src/app/admin/loading.tsx` e `src/app/app/loading.tsx` — skeletons
  específicos para a área respectiva.

*A11y:*
- `aria-label` em todos os botões só com ícone:
  - Admin tags: subir, descer, editar, apagar (com nome da tag).
  - Admin vídeos: editar, apagar (com título do vídeo).
  - Admin clientes: copiar link de convite.
  - Admin sidebar mobile: "Abrir menu".
- Tabelas mantêm overflow-x-auto para scroll horizontal limpo em mobile.

*Player mobile:*
- Padding responsivo (`px-4 md:px-6`) na página do vídeo.

**Decisões técnicas chave:**
- **Sheet em vez de drawer custom** — shadcn `Sheet` já tinha sido adicionado
  na Fase 0 e tem o pattern certo para sidebar mobile.
- **Tabelas continuam tabelas em mobile** (não cards) — o overflow horizontal
  é OK para o número de colunas que temos, e Inês prefere consistência entre
  desktop/mobile na admin. Reabrir se houver pedido real.
- **`error.tsx` com email para Inês** — melhor UX do que stack trace genérico;
  o digest dá-lhe info se Sentry/etc for adicionado depois.
- **Não adicionei Suspense boundaries internas** — `useQuery` do Convex já
  trata loading state com skeletons em cada client component. Route-level
  `loading.tsx` cobre o caso de transition entre rotas.
- **Mobile audit ficou em "respondeu suficientemente"** — não fiz card
  variants das tabelas porque o uso real (Inês operando à secretária) não o
  justifica. Documentado caso mude.

**Pendente / decisões adiadas:**
- **Welcome video real** — bloqueado por gravação da Inês. Quando estiver
  pronto: upload ao Bunny, criar entrada em `/admin/videos` com
  `isWelcome: true`. O fallback "Bem-vindo à tua biblioteca" desaparece
  automaticamente.
- **Lighthouse audit / bundle analyze** — fazer após primeiro deploy real
  com NEXT_PUBLIC_SITE_URL definido. Mais valor com produção real do que
  com localhost.
- **Empty states em rotas admin stub** (analytics quando não há dados, etc.)
  — já cobertos com mensagens "Sem visualizações ainda", "Sem dúvidas em
  aberto", etc. nas Fases 4-6.
- **Sentry / observability** — fora do scope. Próximo passo natural após
  primeiro deploy.

---

## Fase 9 — Deploy + iterações pós-MVP (2026-05-08)

**Objectivo:** subir a aplicação a produção (Vercel + Convex cloud) e
responder a fricção real detectada durante setup. Várias features
adicionadas em response a feedback no acto.

**Commits chave:** `ec46beb` (deploy prep), `4d4ea6e` (build fix), `ca0a6d4`
(commit `_generated/`), `61233a0` (auth metadata fix), `84e6f29` (Bunny
picker), `9a679b1` (picker reactivo), `192fb24` (private tags), `a61dc13`
(welcome embed), `5ce19ec` (general questions).

### Deploy infra

- **Repo público:** `aeroagency-labs/biblioteca-shopify` (privado no
  GitHub).
- **Convex deployments:**
  - Production: `ideal-giraffe-833.eu-west-1.convex.cloud`
  - Dev (developer-personal): `benevolent-mole-630.eu-west-1.convex.cloud`
- **Vercel:** scope `aero-agencys-projects` (ou outro — CLI local não
  vê o projecto, criado via dashboard).
- **`scripts/push-vercel-env.sh`** + **`DEPLOY.md`** (passo-a-passo
  completo) escritos como parte do prep.

### Mudança de workflow: `convex/_generated/` committed

Tentámos a abordagem canónica `npm run build = "convex deploy --cmd
'next build'"` mas falhou silenciosamente em CI Vercel — não regenerava
`_generated/`, build quebrava com 23 "Module not found" mesmo com
`CONVEX_DEPLOY_KEY` definido. Solução pragmática: removeu-se
`convex/_generated/` do `.gitignore` e committa-se. Build script voltou
a `next build` puro.

Trade-off documentado em `CLAUDE.md` gotcha #6: precisa commitar
regenerados quando schema muda.

### Bug auth: `upsertFromIdentity` lia o role do sítio errado

JWT template "convex" emite `{ aud, metadata: {...} }`. O
`upsertFromIdentity` lia `claims.role` no top-level (que nunca existia)
e gravava todos os users como `role: "client"` na DB — mesmo quando
Clerk public_metadata tinha `role: "admin"`.

Sintoma: server-side `requireStaff()` deixava entrar em `/admin`
(porque lia `sessionClaims.metadata.role` directo do default session),
mas Convex mutations falhavam com "Apenas admin" porque a row local
tinha role errado.

Fix em `61233a0`: `claims.metadata?.role` com fallback para
`claims.role`. **Sign out + sign in obrigatório após o fix** para o
`<SyncUser>` correr o upsert com role correcto.

### Clerk: 2 sítios para o claim `metadata`

Outra surpresa: o claim `metadata: {{user.public_metadata}}` precisa de
estar em **dois** sítios independentes do Clerk dashboard:

1. **Sessions → Customize session token** → para Next.js middleware
   (`auth()` server-side)
2. **JWT Templates → convex → Claims** → para Convex queries/mutations

Foram momentos diferentes da debugging session — o utilizador adicionou
o claim só no JWT template e ficámos com `/admin` a redireccionar para
`/app` (porque o middleware lia o default session sem claim).

### Bunny library picker (`/admin/videos`)

Antes: workflow era "abrir Bunny dashboard, copiar GUID, voltar à app,
colar". Friction alta para batch.

Agora: action `convex/bunny.ts:listLibraryVideos` (Node runtime) chama
`https://video.bunnycdn.com/library/{lib}/videos`. UI nova com:
- Grid de cards com thumb + título + duração + status
- Filtros: "Não adicionados" / "Já na biblioteca" / "Todos" com contagem
- Cards já-importados são reactivos via `useQuery(api.videos.list)` —
  mostram badges Publicado/Rascunho + tags + ★ Boas-vindas em tempo
  real
- Botão "Adicionar" → abre o form com Bunny ID + título + thumbnail
  pré-preenchidos
- Botão "Editar" para já-importados

Env vars novas no Convex prod: `BUNNY_STREAM_API_KEY`,
`BUNNY_LIBRARY_ID`, `BUNNY_CDN_HOSTNAME`.

Helper `convex/bunnyHelpers.ts:listImportedGuids` — query separada para
o cruzamento (não pode estar no mesmo módulo "use node").

### Categorias privadas

Caso de uso: vídeo de walkthrough específico para a loja de um cliente.
Outros clientes não devem ver.

Schema:
- `tags.isPrivate: optional<boolean>`
- `tags.allowedUserIds: optional<Id<"users">[]>`

Helpers em `_helpers.ts`:
- `isTagVisibleTo(tag, user)` — staff sempre; cliente se pública ou em
  `allowedUserIds`
- `isVideoVisibleTo(ctx, videoId, user)` — vídeo sem tags = público;
  com tags = visível se pelo menos uma tag for visível ao user

Queries actualizadas: `tags.list/getBySlug`, `videos.list/getById/
listByTag/listRelated/getWelcome/search`. Todas filtram para clientes;
staff vê tudo.

UI tag form: switch "Privada" + multi-checkbox de clientes (carrega de
`api.users.listClientsWithActivity`). Tabela admin mostra badge
"🔒 Privada · N".

**Workflow:** convidar cliente em `/admin/clientes` → criar tag
privada com cliente atribuído → vídeo com essa tag → cliente vê;
outros não.

### Welcome video embedded na home

Antes: card preto com botão "Ver agora" que ia ao detail page.

Agora: `<BunnyPlayer />` directamente no card. Cliente abre `/app` e
tem o vídeo pronto a tocar. Mantém-se descrição + 2 links: "Ver em
ecrã cheio" (para related + Dúvidas) e "Tens dúvidas? Pergunta aqui."

### Dúvidas gerais (não ligadas a vídeo)

`questions.videoId` passou a opcional. Quando undefined = dúvida geral.

- `convex/questions.ts:listGeneral` — nova query
- `QuestionThread` aceita `videoId` opcional; sem ele faz listGeneral
  + create sem videoId
- Home cliente: nova secção "Dúvidas gerais" entre welcome video e
  Categorias
- `/admin/duvidas` inbox + detail mostram "Dúvida geral" em itálico
  quando `q.video` é null
- `/app/conta`: dúvidas gerais com label "Dúvida geral" e link para
  `/app`
- `analytics.videosWithOpenQuestions`: salta dúvidas gerais

### UI fixes

- Anton headline `leading-[0.95]` → `1.05` → `1.15` (várias iterações
  até desaparecer overlap)
- `highlight-neon` utility: vertical padding `0.05em` → `0` (a caixa
  amarela vazava acima do cap-height e comia o leading clearance)
- Player page padding responsivo `px-4 md:px-6`
- Marketing layout reactivo a `auth()`: header mostra "Ir para a
  plataforma →" se autenticado, "Entrar" se guest
- SignIn/SignUp components: `forceRedirectUrl="/app"` (default Clerk
  ia para `/`)
- Domínio Inês actualizado: `inesmorais.pt` → `inesmorais.com` em
  todos os links + emails

**Pendente após esta fase:**
- Welcome video real (Inês grava + upload)
- Conteúdo inicial (5-10 vídeos pela Inês)
- Testimonials reais (substituir 4 placeholders)
- Domínio definitivo na Vercel + actualizar `NEXT_PUBLIC_SITE_URL` /
  `SITE_URL`
- Clerk Allowed origins do domínio
- Email templates Clerk com tom Inês (opcional)
- Webhook Clerk `user.deleted` (opcional)
- Sentry / observability (opcional)
- Lighthouse audit em produção
- Notificações por email de respostas a dúvidas (BRIEF disse zero
  notifs, mas com dúvidas gerais o cliente pode esquecer-se de voltar
  — re-considerar)
- Indicador "Já vi" nos vídeos (videoViews já regista)
- Secção "Continuar a ver" usando `videoViews.lastSeen`

---

## Roadmap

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
✅ Fase 9  Deploy + iter   Vercel/Convex, Bunny picker, private tags,
                            welcome embed, dúvidas gerais
```

MVP em produção. Próximas pedras: Inês gravar conteúdo real,
testimonials, domínio definitivo. Iterar com base em uso real.

---

## Setup pendente do user (não-bloqueante)

- [x] ~~Clerk dashboard:~~ keys reais já em Vercel + .env.local
- [x] ~~Clerk JWT template `convex`~~ criado, com `aud + metadata`
- [x] ~~Clerk Sessions → Customize session token~~ tem `metadata`
- [x] ~~Clerk user metadata~~ `{ "role": "admin" }` definido para André
- [x] ~~Convex login + cloud deployment~~ — production
      `ideal-giraffe-833`, dev `benevolent-mole-630`
- [x] ~~Bunny.net~~ library + API key configurados
- [x] ~~GitHub repo~~ `aeroagency-labs/biblioteca-shopify` (privado)
- [x] ~~Vercel project~~ linkado
- [ ] **Domínio definitivo** na Vercel + actualizar
      `NEXT_PUBLIC_SITE_URL` em Vercel env e `SITE_URL` em Convex env
- [ ] **Clerk Allowed origins** do domínio Vercel
- [ ] **Welcome video** gravado e importado via picker com
      `isWelcome: true`

---

## Fase 10 — Remoção da feature Q&A (2026-05-14)

**Objectivo:** retirar por completo a área "Dúvidas" da plataforma. A
Inês decidiu que a área não justificava o custo cognitivo (badges,
notificações implícitas, manutenção de inbox).

**Removido:**

- **Backend Convex:**
  - Tabelas `questions` e `questionAttachments` (incluindo todos os
    indexes) tiradas de `convex/schema.ts`. Convex aplica o schema novo
    no próximo deploy — dados existentes em prod ficam órfãos sem
    type-safety. Decisão tomada com a Inês: zero dados úteis a
    preservar.
  - `convex/questions.ts` — ficheiro inteiro apagado (queries
    `listByVideo`, `listOpenForStaff`, `listGeneral`, `getById`,
    `countByVideo`, `unreadCount`, `listMine`; mutations `create`,
    `answer`, `resolve`, `remove`, `generateUploadUrl`).
  - `convex/videos.ts:remove` — cascade delete a `questions` e
    `questionAttachments` removido.
  - `convex/users.ts:listClientsWithActivity` — campo `openQuestions`
    removido do retorno.
  - `convex/analytics.ts` — removida a query `videosWithOpenQuestions`
    e o campo `openQuestions` no `summary`.

- **Frontend:**
  - Rotas `/admin/duvidas` (inbox + detalhe) e `/app/conta` apagadas.
  - Componentes `QuestionThread`, `TiptapEditor`, `UnreadBadge`
    (admin nav) e `ClientQuestionsLink` (header cliente) eliminados.
  - `client-home.tsx` — secção "Dúvidas gerais" e link "Tens dúvidas?
    Pergunta aqui" no welcome card removidos.
  - `_player-view.tsx` — `<Tabs>` com separador "Dúvidas" substituído
    por descrição directa.
  - `admin-sidebar.tsx` — item "Dúvidas" removido (e badge associado).
  - `admin/equipa/_view.tsx` — texto sobre acesso a `/admin/duvidas`
    actualizado; descrição do role `editor` ajustada.
  - `admin/analytics/_view.tsx` — card "Vídeos com mais dúvidas" e stat
    "Dúvidas a aguardar fecho" removidos; grid de stats passou de 4 para
    3 colunas.
  - `admin/clientes/_view.tsx` — coluna "Dúvidas" removida da tabela.

- **Dependências:**
  - `@tiptap/extension-image`, `@tiptap/extension-placeholder`,
    `@tiptap/pm`, `@tiptap/react`, `@tiptap/starter-kit` desinstalados.

- **Tipos gerados:**
  - `convex/_generated/api.d.ts` — referência a `questions` removida
    manualmente (codegen exige deployment Convex; build passa porque
    `api.js` usa `anyApi`). Próximo `npx convex dev` regenera.

**Impacto secundário:**

- Role `editor` perde a sua única responsabilidade própria
  (responder dúvidas) — ver Fase 11 para a remoção subsequente.
- Build verde: `npm run build` + `cd convex && npx tsc --noEmit -p .`.

**Não removido (dependências partilhadas):**

- `Convex File Storage` continua disponível para futuras features
  (ex: anexos em settings, branding uploads).
- Tabelas `videoViews` e `settings` intactas.
- [ ] **5-10 vídeos iniciais** importados

---

## Fase 11 — Remoção do role `editor` + área Equipa (2026-05-14)

**Objectivo:** colapsar o sistema de roles para apenas `admin` e
`client`. Sem dúvidas, o `editor` ficou sem propósito; a área
`/admin/equipa` (gestão de editores) também perdeu sentido.

**Pré-condição:** zero users com `role: "editor"` em produção
(confirmado pela Inês). Caso contrário Convex schema validation
rejeitaria a tabela `users` no próximo deploy.

**Removido:**

- **Schema (`convex/schema.ts`):**
  - `users.role` passou de `union(admin, editor, client)` para
    `union(admin, client)`. Index `by_role` mantém-se.

- **Backend Convex:**
  - `convex/_helpers.ts` — `Role` type sem editor; `requireStaff`
    eliminado; `isTagVisibleTo` e `isVideoVisibleTo` simplificadas
    (só verificam `admin`).
  - `convex/users.ts` — `setRole` aceita só `admin|client`;
    `upsertFromIdentity` mapeia tudo o que não seja `admin` para
    `client`; `list` exige `admin`; `listStaff` query removida.
  - `convex/usersAdmin.ts:invite` — arg `role` aceita só
    `client|admin`.
  - `convex/videos.ts` — comentário sobre staff actualizado.

- **Frontend:**
  - Rota `/admin/equipa` (page + `_view`) apagada.
  - `src/lib/auth.ts` — `Role` sem editor; `requireStaff` eliminado;
    `getRole` mapeia para `admin|client`.
  - `src/proxy.ts` — admin guard verifica só `role === "admin"`.
  - `src/app/admin/layout.tsx` — usa `requireAdmin` (sem prop role
    para sidebar).
  - `src/components/admin-sidebar.tsx` — `Role` type removido,
    `adminOnly` flag removida (tudo admin), header mostra
    "Administrador" fixo, item "Equipa" removido do nav.

**Verificação:**

- `npm run build` ✅ — `/admin/equipa` ausente da lista de rotas.
- `cd convex && npx tsc --noEmit -p .` ✅.
- `grep editor` no código aplicação — zero matches.

**Aviso para retomadas futuras:**

- Se aparecer um caso para staff intermédio (ex: editor de conteúdo
  só para vídeos), reintroduzir `editor` no schema, em
  `_helpers.requireStaff` e na sidebar; criar rota dedicada antes
  de convidar membros.
