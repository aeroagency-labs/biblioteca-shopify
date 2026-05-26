# DEPLOY — Biblioteca Shopify para Vercel

Guia de deploy do MVP. Lê tudo antes de começar — alguns passos têm
dependências externas (Clerk, Convex cloud) que demoram alguns minutos
e que se forem feitos fora de ordem causam env vars partidos em
produção.

---

## Resumo do que vamos fazer

```
1. Convex cloud         (5 min)  → app deixa de depender de localhost
2. Clerk production     (10 min) → activar instance prod + recolher chaves live
3. Bunny library        (já feito) → confirmar
4. Vercel link          (1 min)  → criar projecto
5. Push env vars        (3 min)  → script helper inclui
6. Deploy preview       (2 min)  → primeira build
7. Configurar Clerk     (5 min)  → SITE_URL nos JWT templates
8. Promote a produção   (1 min)
```

---

## 1. Convex cloud (BLOQUEADOR)

O deployment actual é **`anonymous-biblioteca-shopify`** local em
`http://127.0.0.1:3210` — Vercel não consegue chegar lá. Tens de migrar
para o cloud deployment `benevolent-mole-630.eu-west-1.convex.cloud`
que já tens registado no Convex.

**Nota sobre `_generated/`:** o repo agora commita `convex/_generated/`
(diferente do default Convex). Razão histórica: tentámos
`convex deploy --cmd 'next build'` mas o deploy CLI não regenerou os
ficheiros no ambiente Vercel preview (problema de deploy key). Solução
mais robusta foi commitar. Sempre que o schema mudar, regenera local
com `npx convex dev` e commita os ficheiros de `convex/_generated/`.

Push do schema/funções para o cloud Convex faz-se separadamente:
- Local: `npx convex dev` (durante desenvolvimento)
- Manual production: `npx convex deploy`
- Build com convex deploy: `npm run build:with-convex-deploy`

```bash
cd /Users/andrebarbosa/biblioteca-shopify

# 1.1 Logout do anonymous + login na conta cloud
npx convex logout
npx convex login

# 1.2 Linkar ao cloud deployment + push do schema
npx convex dev
# → Vai criar/linkar ao projecto e regenerar convex/_generated/
# → Ctrl+C quando vires "Convex functions ready!"

# 1.3 Verificar URL nova (deve ser https://benevolent-mole-630.eu-west-1.convex.cloud)
grep CONVEX .env.local

# 1.4 Set env vars no Convex deployment cloud
# Clerk production issuer: Clerk Dashboard → JWT Templates → convex → Issuer URL.
# Em produção costuma ser https://clerk.<teu-dominio>.
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://clerk.<teu-dominio>
# Convites por Clerk SDK correm no Convex, portanto a live secret key tem
# de existir também no Convex deployment.
npx convex env set CLERK_SECRET_KEY <sk_live_da_clerk_prod>
npx convex env set SITE_URL https://biblioteca-shopify.vercel.app

# 1.5 Confirmar que convex/_generated/ está committed
git status convex/_generated/
# Se aparecer untracked: git add convex/_generated/ && git commit -m "..."
```

**Confirmação:** `grep CONVEX_DEPLOYMENT .env.local` deve mostrar
`prod:benevolent-mole-630` (ou similar — não `anonymous:`).

---

## 2. Clerk production (BLOQUEADOR)

Para produção não uses a instance Development nem keyless mode. A Clerk
production usa chaves `pk_live_...` / `sk_live_...` e um issuer diferente
do dev.

No Clerk dashboard:

1. No topo do dashboard, muda de **Development** para **Production** ou
   cria a production instance.
2. Em **Domains**, configura o domínio público. Para uma production
   instance real, usa um domínio teu e segue os DNS records indicados
   pela Clerk.
3. Em **API Keys**, copia:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_live_...`
   - `CLERK_SECRET_KEY=sk_live_...`
4. Em **JWT Templates**, cria/confirma o template `convex`.
   Copia o **Issuer URL** production.
5. Em **Sessions → Customize session token**, confirma que existe:
   ```json
   { "metadata": "{{user.public_metadata}}" }
   ```
6. Em **Users → <o teu user> → Public metadata**, define:
   ```json
   { "role": "admin" }
   ```

Edita `.env.local` e substitui as duas chaves Clerk pelas live keys.
Confirma sem imprimir os secrets completos:

```bash
grep "^NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY\|^CLERK_SECRET_KEY" .env.local | cut -c1-50
```

Devem começar por `pk_live_` e `sk_live_`.

Actualiza também o Convex production deployment:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://clerk.<teu-dominio>
npx convex env set CLERK_SECRET_KEY <sk_live_da_clerk_prod>
npx convex env set SITE_URL https://biblioteca-shopify.vercel.app
npx convex deploy
```

**Webhook secret:** Só é necessário se quiseres o handler em
`/api/webhooks/clerk` (sync de user.deleted). Decisão BRIEF: adiado
para Fase pós-MVP. Podes deixar o `whsec_xxx` placeholder por agora.

---

## 3. Bunny library

Confirmar que `NEXT_PUBLIC_BUNNY_LIBRARY_ID`, `NEXT_PUBLIC_BUNNY_CDN_HOSTNAME`
e `BUNNY_STREAM_API_KEY` estão definidos com valores reais. Se ainda
não tiveres, vai a https://dash.bunny.net → Stream → Library → API.

A `BUNNY_STREAM_API_KEY` é necessária se quiseres o thumbnail fetcher
(adiado para v2). Para o MVP funcionar (cliente vê vídeos via embed),
basta `LIBRARY_ID` + `CDN_HOSTNAME`.

---

## 4. Vercel link (cria projecto)

```bash
# CLI desactualizada — opcional mas recomendado
npm i -g vercel@latest

vercel whoami
# → deve ser aiaeroagency-6964 (ou outra org)

# Linkar (cria projecto novo se não existir)
vercel link
# Quando perguntar:
# - Set up and develop "biblioteca-shopify"? → Yes
# - Which scope? → escolhe a org desejada
# - Link to existing project? → No
# - Project name? → biblioteca-shopify (ou outro)
# - In which directory? → ./
```

Vai criar `.vercel/` (gitignored) com refs do projecto.

---

## 5. Push env vars

Helper script: `scripts/push-vercel-env.sh` (criado nesta fase). Lê
`.env.local`, salta as chaves de Convex local (`CONVEX_DEPLOYMENT` com
prefixo `anonymous:`) e empurra todas as outras para os ambientes
**production** e **preview**.

```bash
chmod +x scripts/push-vercel-env.sh
./scripts/push-vercel-env.sh
```

Verifica:

```bash
vercel env ls production
vercel env ls preview
```

Deve listar todas as keys excepto `CONVEX_DEPLOYMENT` (esta fica só
para dev local — o frontend lê só `NEXT_PUBLIC_CONVEX_URL`).

> **Como funciona o build na Vercel:** o script `npm run build` corre
> apenas `next build`. O `convex/_generated/` está committed no repo,
> portanto os imports resolvem. O Convex backend (cloud) tem de ser
> deployed separadamente via `npx convex deploy` quando o schema muda.

---

## 6. Deploy preview

```bash
vercel
# Cria deploy preview na URL temporária
```

Visita o URL de preview impresso na consola. Confirmar:
- Landing carrega
- `/sign-in` mostra Clerk component
- Não há erros de Convex (network tab)

Se o sign-in falhar com "wrong issuer", volta ao Clerk dashboard e
verifica que tens o JWT template `convex` criado (Sessions → Customize
session token).

---

## 7. Configurar Clerk para o domínio

No Clerk dashboard:

1. **Domains:** confirmar o domínio production e DNS records.
2. **Sessions → Customize session token:** confirmar que tem o claim
   `{ "metadata": "{{user.public_metadata}}" }`.
3. **Users → \<o teu user\> → Public metadata:** definir
   `{ "role": "admin" }`.
4. **Allowed origins / redirect URLs** se houver lista — incluir o domínio
   production e os paths `/sign-in`, `/sign-up` e `/app`.
5. **JWT Templates → convex:** confirmar que o Issuer URL production é o
   mesmo valor definido em `CLERK_JWT_ISSUER_DOMAIN` no Convex production.

---

## 8. Promote a produção

Quando o preview estiver OK:

```bash
vercel --prod
```

Ou via dashboard: Promote to Production no deployment de preview.

**Após produção:**
- Voltar ao Clerk → adicionar `https://biblioteca-shopify.vercel.app`
  como Allowed origin se ainda não estiver.
- Voltar ao Convex env: `npx convex env set SITE_URL https://biblioteca-shopify.vercel.app`
  (já feito na fase 1, mas confirmar).

---

## Troubleshooting

**"Could not find Convex deployment"** em build  
→ `NEXT_PUBLIC_CONVEX_URL` aponta para localhost. Re-fazer fase 1.

**Clerk "wrong issuer" / Convex `isAuthenticated: false` após login**
→ JWT template `convex` em falta no Clerk production, ou
  `CLERK_JWT_ISSUER_DOMAIN` no Convex production diferente do issuer real
  do Clerk production.

**Convites por email não chegam**  
→ Action `users.invite` precisa de `CLERK_SECRET_KEY=sk_live_...` no
  Convex env. A Next app também precisa da live secret key na Vercel, mas
  os convites são chamados a partir do Convex. Confirmar com
  `npx convex env list`.

**OG image em branco / 500**  
→ Edge runtime pode falhar se `NEXT_PUBLIC_SITE_URL` estiver mal
  formado. Confirmar `vercel env ls production | grep SITE_URL`.

**Build falha em `convex/_generated/`**  
→ `_generated/` é gitignored. A Vercel faz `npm install` que dispara
  o postinstall do Convex se configurado, ou então ele é regenerado
  durante o build se houver `npx convex deploy` no build command.
  Solução: adicionar `"build": "next build"` continua, mas para o
  Convex deploy automático em CI ver "Convex CI integration" abaixo.

---

## Convex CI integration (opcional, recomendado)

Para o deployment Convex actualizar automaticamente em cada push:

1. Get deploy key: `npx convex auth get-deploy-key` (ou Convex dashboard
   → Settings → Deploy Keys).
2. Vercel env: `vercel env add CONVEX_DEPLOY_KEY production` →
   colar o deploy key.
3. Update `package.json`:
   ```json
   "scripts": {
     "build": "convex deploy --cmd 'next build'"
   }
   ```
4. Re-deploy. O Convex agora faz push do schema antes do Next build.

---

## Checklist final

- [ ] Convex cloud linked (`grep CONVEX_DEPLOYMENT .env.local` ≠ anonymous)
- [ ] Clerk production instance activa
- [ ] Clerk `pk_live_` + `sk_live_` em `.env.local`
- [ ] Clerk `pk_live_` + `sk_live_` na Vercel production
- [ ] Convex production env tem `CLERK_JWT_ISSUER_DOMAIN` production
- [ ] Convex production env tem `CLERK_SECRET_KEY=sk_live_...`
- [ ] `vercel link` feito
- [ ] `./scripts/push-vercel-env.sh` corrido sem erros
- [ ] Preview deploy passa (sign-in funciona, Convex liga)
- [ ] Clerk production JWT template `convex` confirmado
- [ ] `role: admin` no teu user
- [ ] `vercel --prod` corrido
- [ ] Domínio público adicionado a Clerk Allowed origins
