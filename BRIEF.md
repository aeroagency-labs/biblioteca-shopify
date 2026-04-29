# Biblioteca Shopify — Project Brief

**Cliente:** Inês Morais (Shopify Partner & Web Design)
**Data de início:** 2026-04-29
**Status:** Brief fechado, pronto para scaffold

---

## 1. Visão & Posicionamento

Plataforma de vídeo-formação para **donos de lojas Shopify recém-criadas** pela Inês Morais. Substitui/complementa as **3 sessões de formação 1-a-1** que ela hoje oferece no pacote "Finalização de Loja Shopify", criando um repositório permanente de aprendizagem que escala sem consumir tempo dela.

**Beneficio para a Inês:** menos sessões repetitivas → mais margem por cliente.
**Beneficio para o cliente:** referência permanente, consulta quando precisa, ritmo próprio.

**Tagline interna:** _"O segundo passo para a tua loja online."_ (depois da Inês entregar o site, este é o sítio onde aprende a operá-lo.)

---

## 2. Stack Confirmado

| Camada | Tecnologia | Função |
|--------|-----------|--------|
| Framework | **Next.js** (App Router) | Frontend + API routes |
| Hosting/Deploy | **Vercel** | Production + preview por PR |
| Database | **Convex** | Tabelas reactivas, file storage, crons |
| Auth | **Clerk** | Login, invites, roles via metadata |
| Styling | **Tailwind CSS** + **shadcn/ui** | Componentes UI |
| Editor texto rico | **Tiptap** | Q&A no separador "Dúvidas" |
| Vídeo | **Bunny.net** (Bunny Stream) | Hosting + CDN + player |
| Versionamento | **Git + GitHub** | Source control |
| Workflow Claude | **Conductor** | Workspaces paralelos por feature |

**Não usamos (v1):** Resend (sem emails operacionais), Stripe (sem billing), Algolia (search via Convex search index), i18n (só PT).

---

## 3. Decisões da Entrevista (10 rondas)

### 3.1 Produto & Acesso

- **Modelo de negócio:** SaaS single-customer (Inês). Conteúdo = benefício incluído no pacote dela, sem self-signup público, sem cobrança ao cliente final.
- **Acesso:** Inês convida manualmente cada cliente quando termina uma loja. Acesso **vitalício**.
- **Multi-user por cliente:** **Não** — 1 conta por cliente. Dono partilha credenciais se quiser.

### 3.2 Conteúdo

- **Estrutura:** **Catálogo plano** com **múltiplas tags** por vídeo (não cursos sequenciais).
- **Origem dos vídeos:** Inês grava ela própria (screen-recordings do Shopify backoffice).
- **Upload:** Manual no painel Bunny.net → admin cola Video ID + thumbnail no formulário interno.
- **Vídeos relacionados:** **Automático** — mesma(s) tag(s), últimos N.
- **Welcome video:** Card destacado na homepage do cliente — **"Começa por aqui — Boas-vindas"** (vídeo da Inês a apresentar a plataforma).

### 3.3 Página de cada vídeo

- Player Bunny embed
- Título
- Descrição escrita
- **Separador "Dúvidas"** com Tiptap (cliente abre questão; pode anexar **screenshots** via Convex File Storage)
- Lista de vídeos relacionados

### 3.4 Q&A

- **One-shot** — cliente pergunta → Inês/equipa responde → fecha. **Sem threads aninhadas.**
- **Anexos:** Imagens/screenshots permitidos (Convex storage).
- **Notificações por email:** **Não.** Q&A é in-app puro. Implica **badges visíveis** ("3 dúvidas pendentes" no admin, "Tens resposta nova" para cliente).

### 3.5 Roles & Permissões

| Role | Quem | Permissões v1 |
|------|------|---------------|
| `admin` | Inês | Tudo: vídeos, tags, clientes, dúvidas, analytics, configurações, equipa |
| `editor` | Equipa Inês Morais | **Apenas responder dúvidas** |
| `client` | Donos de loja | Ver vídeos, abrir dúvidas, ver respostas |

### 3.6 Cliente — Experiência

- **Homepage logged-in:** Card "Começa por aqui" (welcome video) + grelha de **categorias/tags em destaque** + **barra de pesquisa global** (transversal por título e descrição).
- **Onboarding primeira vez:** Vídeo de boas-vindas em destaque na homepage (não modal, não tour forçado).
- **Multi-idioma:** **Apenas PT.**

### 3.7 Admin — Áreas (todas v1)

1. **Vídeos** — CRUD, atribuir tags, marcar welcome
2. **Tags/Categorias** — CRUD, reordenar, cor/ícone
3. **Clientes** — convidar, listar, desativar, ver actividade
4. **Dúvidas** — inbox, responder com Tiptap, marcar resolvida
5. **Analytics** — vídeos mais vistos, clientes mais activos, vídeos com mais dúvidas
6. **Configurações** — branding (placeholder, fixo para Inês), página inicial em destaque

### 3.8 Landing Pública

- **Tipo:** Rica — produto autónomo com hero, sobre, FAQ, prova social, CTA "conhece o serviço da Inês →"
- **Acesso:** Pública em `/`. Versão lite-marketing mesmo sem self-signup, prepara terreno para futura abertura.
- **SEO:** Meta + Open Graph + sitemap.

### 3.9 Domínio

- **TBD** — decidir entre `bibliotecashopify.pt`, `formacao.inesmorais.pt`, ou outro. Configurável via Vercel domain settings em qualquer altura.

---

## 4. Identidade Visual (extraída do PDF "Falta aqui a sua marca!")

### 4.1 Paleta

- **Primary (ink):** `#0E0E0E` (preto)
- **Background:** `#FAFAFA` (off-white) / `#FFFFFF`
- **Accent signature:** `#D9F23C` (lime/yellow-green neon — cor diferenciadora da Inês, herança do branding)
- **Suporte:** laranjas vibrantes, vermelho/coral, verde-oliva (paleta secundária do moodboard, usar com moderação)

### 4.2 Tipografia

- **Display/Headlines:** **Anton** (Google Fonts, heavy bold, all-caps statements)
- **Body/UI:** **Aileron** (alternativa: Poppins se Aileron não disponível em Google Fonts standard)
- **Serif accent (esporádico):** Noto Serif Display

### 4.3 Estética

- **Neubrutalism** — high-contrast, blocos sólidos, statement headlines, "highlighter" amarelo-neon como destaque
- Cantos arredondados moderados, shadows duras (não soft)
- Whitespace generoso, mas com explosões de cor controladas

---

## 5. Arquitetura Técnica (resumo)

### 5.1 Schema Convex (high-level)

```
users         { clerkId, email, name, role, isActive, lastSeenAt }
videos        { title, description, bunnyVideoId, thumbnailUrl, duration, isPublished, isWelcome }
tags          { name, slug, color, icon, order }
videoTags     { videoId, tagId }                              // M:N
questions     { videoId, askedBy, questionContent (Tiptap JSON), answeredBy, answerContent, status }
attachments   { questionId, storageId, isAnswer }
videoViews    { videoId, userId, viewedAt, progressSeconds }  // tracking + "continuar"
settings      { key, value }
```

Indexes obrigatórios:
- `users.by_clerk_id`, `users.by_role`
- `videos.by_published`, `videos.search_videos` (search index)
- `questions.by_status`, `questions.by_video`, `questions.by_user`
- `videoTags.by_video`, `videoTags.by_tag`

### 5.2 Routes Next.js

```
app/
├── (marketing)/
│   ├── page.tsx                # Landing pública
│   ├── faq/page.tsx
│   └── sobre/page.tsx
├── (auth)/
│   ├── sign-in/[[...sign-in]]
│   └── sign-up/[[...sign-up]]
├── app/                        # Cliente authenticated (route group)
│   ├── page.tsx                # Homepage
│   ├── search/page.tsx
│   ├── tag/[slug]/page.tsx
│   ├── video/[id]/page.tsx
│   └── conta/page.tsx
├── admin/
│   ├── page.tsx                # Dashboard
│   ├── videos/[...]
│   ├── tags/[...]
│   ├── clientes/[...]
│   ├── duvidas/[...]
│   ├── analytics/page.tsx
│   ├── equipa/page.tsx
│   └── configuracoes/page.tsx
└── api/
    └── webhooks/clerk/route.ts # Sync Clerk → Convex
```

### 5.3 Middleware & Guards

- **Clerk middleware** protege `/app/*` e `/admin/*`
- **Role guard** em `/admin/*` — só `admin` ou `editor`
- **Editor sub-guard** — editor só acede a `/admin/duvidas/*`
- Marketing routes (`/`, `/faq`, `/sobre`) públicas

### 5.4 Bunny.net Integration

- **Setup:** Library ID + API Key em env vars (Vercel + Convex)
- **Upload flow v1:** Inês carrega no painel Bunny → copia Video ID → cola no admin
- **Embed:** iframe oficial (`iframe.mediadelivery.net/embed/{libraryId}/{videoId}`) com config de player branded
- **Thumbnail:** Bunny gera auto, URL pública guardada em `videos.thumbnailUrl`
- **v2 possível:** signed URLs para conteúdo restrito; upload directo via API.

---

## 6. Plano de Implementação Faseado

| Fase | Conteúdo | Duração estimada |
|------|----------|------------------|
| **0. Setup** | Next.js + Tailwind v4 + shadcn + Clerk + Convex + GitHub + Vercel + design tokens | 1 dia |
| **1. Auth & Roles** | Clerk middleware, webhooks Clerk→Convex, role guards, páginas sign-in/up | 2 dias |
| **2. Admin: Vídeos & Tags** | CRUD vídeos (paste Bunny ID), CRUD tags, M:N videoTags, welcome flag | 3 dias |
| **3. Cliente: Catálogo & Player** | Homepage (welcome + tags + search), página de tag, página de vídeo, related auto | 3 dias |
| **4. Q&A** | Tiptap editor, image upload Convex, criar dúvida, admin inbox, responder, status, badges | 2-3 dias |
| **5. Clientes (admin)** | Convidar via Clerk, lista, desativar, activity tracking | 1 dia |
| **6. Analytics & Configurações** | Top vídeos, clientes activos, vídeos com mais dúvidas, settings | 2 dias |
| **7. Landing pública** | Hero, sobre, FAQ, prova social, SEO | 2 dias |
| **8. Polish & onboarding** | Welcome video integration, mobile responsive, dark patterns audit | 1 dia |

**Total estimado:** ~17-19 dias de trabalho (não consecutivos).

Cada fase = um Conductor workspace separado = uma feature branch = preview deploy independente em Vercel.

---

## 7. Próximos Passos Imediatos

1. ✅ **Brief fechado** (este documento)
2. ⏭️ **Confirmar avanço** — André confirma que pode arrancar Fase 0 (scaffold)
3. ⏭️ **Fase 0 — Scaffold** — Next.js init + dependências + design tokens + primeiro deploy
4. ⏭️ **Setup contas** — Clerk app, Convex deployment, Bunny.net library, GitHub repo, Vercel project

---

## 8. Decisões Pendentes (não-bloqueantes)

- **Domínio final** — pode ser configurado em Vercel a qualquer momento
- **Texto do landing rico** — copy + screenshots reais
- **Branding granular** — logo final da Inês, exact hex da cor signature (extrair do manual dela)
- **Bunny.net player customization** — cores/controlos do player a definir quando tivermos o primeiro vídeo de teste
- **Estratégia de tags inicial** — primeiras 8-12 tags concretas (ex: "Produtos", "Coleções", "Banners", "Apps", "SEO", "Pagamentos", "Envios", "Imposto") — Inês decide
- **Welcome video** — gravação a fazer depois da plataforma estar pronta
