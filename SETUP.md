# Setup — Biblioteca Shopify

Guia para arrancar o projecto localmente. Requer contas em **Clerk**, **Convex**, **Bunny.net**, **GitHub** e **Vercel**.

> **Antes de começar:** garante que o brief em [`BRIEF.md`](./BRIEF.md) está fechado e alinhado.

---

## 1. Clonar e instalar

```bash
git clone <repo-url> biblioteca-shopify
cd biblioteca-shopify
npm install
cp .env.example .env.local
```

Edita `.env.local` à medida que executas os passos abaixo.

---

## 2. Clerk (autenticação)

1. Cria uma application em <https://dashboard.clerk.com>.
2. **API Keys** → copia `Publishable key` e `Secret key` para `.env.local`:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`
3. **JWT Templates** → cria um novo template chamado **`convex`** (Convex precisa). Copia o **Issuer URL** para:
   - `CLERK_JWT_ISSUER_DOMAIN` (no Convex dashboard, não no `.env.local`)
4. **Webhooks** → cria um endpoint `https://<production-url>/api/webhooks/clerk` com eventos `user.created`, `user.updated`, `user.deleted`. Copia o `Signing Secret` para:
   - `CLERK_WEBHOOK_SECRET`
5. **Roles**: em **Sessions → Customize session token**, adiciona `metadata.role` ao claims. Vamos atribuir `admin` via metadata pública depois (o resto fica como `client`).
6. Em [`src/proxy.ts`](./src/proxy.ts) descomenta o bloco `clerkMiddleware` e remove o no-op. (Next.js 16 chama-lhe `proxy.ts` em vez do antigo `middleware.ts`.)
7. Em [`src/app/(auth)/sign-in/...`](./src/app/(auth)) e `sign-up/...` substitui os placeholders por `<SignIn />` / `<SignUp />` de `@clerk/nextjs`.

---

## 3. Convex (database)

```bash
npx convex dev
```

- Faz login no browser quando pedido.
- Escolhe **Create new project** com o nome `biblioteca-shopify`.
- O comando imprime `NEXT_PUBLIC_CONVEX_URL` — copia para `.env.local`.
- Mantém o terminal aberto enquanto desenvolves: faz hot-reload do schema.

No painel Convex (<https://dashboard.convex.dev>):
- **Settings → Environment Variables** → adicionar `CLERK_JWT_ISSUER_DOMAIN`.

---

## 4. Bunny.net (vídeo)

1. Cria conta em <https://bunny.net/> e activa **Stream**.
2. Cria uma **Video Library** chamada `biblioteca-shopify`.
3. Em **API** copia:
   - `Library ID` → `NEXT_PUBLIC_BUNNY_LIBRARY_ID`
   - `API Key` → `BUNNY_STREAM_API_KEY`
   - `CDN Hostname` (algo como `vz-xxxxxx.b-cdn.net`) → `NEXT_PUBLIC_BUNNY_CDN_HOSTNAME`
4. Para **signed URLs** (recomendado para conteúdo restrito): activa "Token Authentication" e copia a **Token Auth Key** → `BUNNY_TOKEN_AUTH_KEY`.

**Workflow de upload:** Inês carrega vídeos no painel Bunny.net → copia o `Video ID` → cola em `/admin/videos/novo`. Sem upload directo via API na v1.

---

## 5. GitHub

```bash
gh repo create biblioteca-shopify --private --source=. --remote=origin --push
```

(ou cria pelo browser e faz `git remote add origin …` + `git push -u origin main`)

---

## 6. Vercel

```bash
npx vercel link
npx vercel env add NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY production preview development
# repete para todas as vars do .env.example
npx vercel deploy --prod
```

Domínio configurável em **Vercel → Project → Domains** depois de decidir o nome final.

---

## 7. Verificar

```bash
npm run dev
```

Abre <http://localhost:3000> — deves ver a landing.
Sem variáveis configuradas, as rotas `/app/*` e `/admin/*` falham (esperado).

---

## 8. Próximos passos (Fase 1: Auth & Roles)

1. Activar Clerk middleware (descomentar em `src/proxy.ts`).
2. Substituir placeholders em `(auth)/sign-in` e `(auth)/sign-up` pelos componentes Clerk.
3. Criar webhook handler em `src/app/api/webhooks/clerk/route.ts` que sincroniza `users` em Convex.
4. Adicionar `ClerkProvider` ao root layout.
5. Criar `convex/users.ts` com mutations: `upsertFromClerk`, `setRole`, `deactivate`.
6. Adicionar guard de role no admin layout (`/admin/*`).
