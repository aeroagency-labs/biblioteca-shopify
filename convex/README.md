# Convex

Backend reactivo: tabelas, ficheiros, queries/mutations.

## Setup inicial (uma vez por developer)

```bash
npx convex dev
```

Isto vai pedir login (browser), criar um deployment dev, e gerar `convex/_generated/`.
Adicione `NEXT_PUBLIC_CONVEX_URL` ao `.env.local` quando o comando o pedir.

## Schema

Ver [`schema.ts`](./schema.ts). Tabelas principais:

- `users` — espelho do Clerk + roles (admin/editor/client)
- `videos` — metadados (Bunny.net IDs)
- `tags` + `videoTags` — categorias (M:N)
- `questions` + `questionAttachments` — Q&A one-shot com anexos
- `videoViews` — tracking
- `settings` — config global

## Auth

Convex valida JWT do Clerk. Configurar em [`auth.config.ts`](./auth.config.ts) e
no painel Convex (`CLERK_JWT_ISSUER_DOMAIN`).
