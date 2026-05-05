# DEPLOY — Biblioteca Shopify para Vercel

Guia de deploy do MVP. Lê tudo antes de começar — alguns passos têm
dependências externas (Clerk, Convex cloud) que demoram alguns minutos
e que se forem feitos fora de ordem causam env vars partidos em
produção.

---

## Resumo do que vamos fazer

```
1. Convex cloud         (5 min)  → app deixa de depender de localhost
2. Clerk credentials    (3 min)  → recolher chaves reais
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

**Importante:** o build script já está configurado para correr
`convex deploy --cmd 'next build'` na Vercel. Para isso funcionar,
a Vercel precisa de um **CONVEX_DEPLOY_KEY** (gerado uma vez no Convex
dashboard). Sem isto, o build falha com "Module not found:
convex/_generated/api" porque `_generated/` é gitignored.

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
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://renewed-werewolf-7.clerk.accounts.dev
# Vais precisar disto na fase 5 (convites por Clerk SDK):
npx convex env set CLERK_SECRET_KEY <sk_test_da_clerk>
npx convex env set SITE_URL https://biblioteca-shopify.vercel.app

# 1.5 Gerar CONVEX_DEPLOY_KEY para a Vercel
# Convex dashboard → Settings → URL & Deploy Key → "Generate Production Deploy Key"
# Guarda o valor — precisas dele na fase 5.
```

**Confirmação:** `grep CONVEX_DEPLOYMENT .env.local` deve mostrar
`prod:benevolent-mole-630` (ou similar — não `anonymous:`).

---

## 2. Clerk credentials (BLOQUEADOR)

A `.env.local` actual ainda tem `pk_test_REPLACE_ME` em
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`. Tem de ser substituído.

```bash
# Vai a https://dashboard.clerk.com → app actual → API Keys
# Copia "Publishable key" (pk_test_...) e "Secret key" (sk_test_...)
```

Edita `.env.local` e substitui as duas linhas. Confirma com:

```bash
grep "^NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY\|^CLERK_SECRET_KEY" .env.local | cut -c1-50
```

Não devem começar por `pk_test_REPLACE_` nem `sk_test_REPLACE_`.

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

**Adicionar manualmente o CONVEX_DEPLOY_KEY** (gerado na fase 1.5):

```bash
vercel env add CONVEX_DEPLOY_KEY production
# cola o valor, escolhe production
vercel env add CONVEX_DEPLOY_KEY preview
# cola o mesmo valor (ou usa um preview deploy key separado)
```

Verifica:

```bash
vercel env ls production
vercel env ls preview
```

Deve listar todas as keys (incluindo `CONVEX_DEPLOY_KEY`) excepto
`CONVEX_DEPLOYMENT` (esta fica só para dev local — o frontend lê só
`NEXT_PUBLIC_CONVEX_URL`).

> **Como funciona o build na Vercel:** o script `npm run build` corre
> `convex deploy --cmd 'next build'`. Primeiro, faz push do schema e
> funções para o Convex deployment cloud (regenerando `_generated/`),
> depois corre `next build`. É por isso que `_generated/` pode ficar
> gitignored — é regenerado em cada CI build.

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

1. **Domains:** adicionar o domínio de preview/produção da Vercel
   (ex: `biblioteca-shopify.vercel.app`).
2. **Sessions → Customize session token:** confirmar que tem o claim
   `{ "metadata": "{{user.public_metadata}}" }`.
3. **Users → \<o teu user\> → Public metadata:** definir
   `{ "role": "admin" }`.
4. **Allowed origins** se houver lista — incluir o domínio Vercel.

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

**Clerk "wrong issuer"**  
→ JWT template `convex` em falta no Clerk, ou `CLERK_JWT_ISSUER_DOMAIN`
  no Convex env diferente do issuer real do Clerk.

**Convites por email não chegam**  
→ Action `users.invite` precisa de `CLERK_SECRET_KEY` no Convex env
  (não no Vercel — é o Convex que faz a chamada). Confirmar com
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
- [ ] Clerk pk + sk reais em `.env.local`
- [ ] `vercel link` feito
- [ ] `./scripts/push-vercel-env.sh` corrido sem erros
- [ ] Preview deploy passa (sign-in funciona, Convex liga)
- [ ] Clerk JWT template `convex` confirmado
- [ ] `role: admin` no teu user
- [ ] `vercel --prod` corrido
- [ ] Domínio público adicionado a Clerk Allowed origins
