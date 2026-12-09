# BarelyBoris

Personal site: resume, a coffee timer, and a small auth-gated page. Photos live in Immich.
SvelteKit 3 on Vercel, sign-in through a self-hosted [Pocket ID](https://pocket-id.org) OIDC provider.

## Development

```sh
bun install
cp .env.example .env   # fill in AUTH_SECRET; Pocket ID values optional in dev
bun run dev
```

Without `POCKET_ID_CLIENT_ID` the sign-in page offers only the local
**Development login** provider, which accepts any username. That keeps the
authenticated UI and `/protected` testable without a Pocket ID round trip.

| Script            | Purpose                                     |
| ----------------- | ------------------------------------------- |
| `bun run dev`     | Vite dev server                             |
| `bun run build`   | Production build, prerendering static pages |
| `bun run preview` | Preview the built app                       |
| `bun run check`   | `svelte-check` with TypeScript              |
| `bun run lint`    | Prettier check plus ESLint                  |
| `bun run format`  | Prettier write                              |

## Layout

| Path                           | Purpose                                       |
| ------------------------------ | --------------------------------------------- |
| `src/routes/+layout.svelte`    | Shell: logo, navigation, sign-in, footer      |
| `src/routes/+layout.server.ts` | Session load for every page                   |
| `src/routes/resume/`           | Resume, plus the Seafar motivation letter     |
| `src/routes/beancounter/`      | Pour-over timer                               |
| `src/routes/protected/`        | Auth-gated page, opted out of prerendering    |
| `src/lib/auth/server.ts`       | Auth.js core wired into `handle` and `locals` |
| `src/lib/auth/pocketId.ts`     | OIDC provider definition                      |
| `src/env.ts`                   | Declared environment variables                |

Static routes are prerendered (`src/routes/+layout.ts`); `/protected` sets
`prerender = false`. The CSP in `vite.config.ts` uses hashes for prerendered
pages and nonces for dynamic ones.

## Pocket ID setup

1. In Pocket ID, create an OIDC client with callback URL
   `https://www.barelyboris.be/auth/callback/pocket-id` (use
   `http://localhost:5299/auth/callback/pocket-id` for local testing).
2. Put `POCKET_ID_ISSUER`, `POCKET_ID_CLIENT_ID` and `POCKET_ID_CLIENT_SECRET`
   in `.env` locally and in the Vercel project's environment variables.
3. Set `AUTH_SECRET` to 32 random bytes (`openssl rand -hex 32`).
4. Add the site URL as one of the client's logout callback URLs (Pocket ID
   rejects an unknown `post_logout_redirect_uri`).

Signing out clears the local session and, when the session carries a Pocket ID
ID token, sends the browser to Pocket ID's `end-session` endpoint so the
identity provider session ends too. The local development provider has no ID
token, so it only clears the cookie.

## Deployment

`@sveltejs/adapter-vercel` builds the serverless function; `vercel.json` keeps
the `/kajakken` redirect. Functions are pinned to `cdg1` (Paris): the OIDC calls
to Pocket ID leave from the function region, and the homelab edge only admits
BE/IS/FR, so the default `iad1` egress was blocked. Set the same environment variables in Vercel before
the first deploy.
