# AGENTS.md

## Commands

```bash
bun run dev        # dev server (http://localhost:3000)
bun run build      # production build
bun run start      # production server
bun run lint       # ESLint (eslint-config-next/core-web-vitals)
bun run typecheck  # bun --check (built-in type checker, Bun 1.4.3+)
bun run check      # typecheck + lint
```

Bun is the only package manager — `bun.lock` is the sole lockfile (no npm/yarn/pnpm). Bun version is pinned in `.mise.toml`. TypeScript is v5 (strict mode, `@/*` → `./src/*`).

No test runner is configured (no `test` script; `src/test/` from the README tree does not exist). Single-package Next.js app — `next-turbo` is just the old repo name; there is no Turborepo or workspace setup. No active CI (`.github/workflows/` exists but is empty).

## Architecture

- **Next.js 16+ App Router** — all routes under `src/app/`. See the agent-rules block at the bottom: read `node_modules/next/dist/docs/` before writing Next-specific code (APIs differ from older versions)
- **API client**: `apiClient` in `src/utils/fetch.ts` (thin wrapper around native `fetch`, not Axios) → `NEXT_PUBLIC_API_URL`. It does **not** attach `Authorization` automatically — callers must pass `headers: { Authorization: \`Bearer ${getToken()}\` }`. It transparently refreshes an expired JWT via `/api/auth/web/refresh` on a 401 (browser only, never during SSR) for authenticated requests and retries once (single shared in-flight refresh), passes `FormData` through for uploads, and defaults to `cache: "no-store"`. Errors are `HttpError`; helpers in `fetch.ts` convert them via `ErrorHandlerAPI` (toasts + login redirect on 401)
- **Auth**: the refresh token is an `HttpOnly` cookie set by the API; scripts never see it. Login, refresh, logout and the GitHub code exchange use `/api/auth/web/*` with `credentials: "include"` (only those routes). `src/utils/Auth.ts` keeps the 15-minute access JWT and a secret-free session marker (UI/redirects only) in host-only `__Host-` cookies. `getToken()` is browser-only; server code reads `cookies()` with `ACCESS_TOKEN_COOKIE` and must check `isAccessTokenFresh()`. Log out with `logoutUser()` — `clearTokens()` can't delete the refresh cookie. The API must be same-site with the app and have this app's origin as `FRONTEND_URL`, so sign-in from `localhost` needs a local backend. Post-login redirects go through `safeRedirectPath()` (`src/utils/redirect.ts`)
- **Diagrams**: Mermaid code blocks (`language-mermaid`) are drawn by Pele; `src/lib/diagram.ts` is the only module that imports it
- **State**: Zustand stores in `src/stores/`
- **Forms**: React Hook Form + Zod schemas in `src/lib/validation.ts`
- **Rich text**: TipTap v3 editor in `src/components/post/Editor.tsx`; code blocks use **highlight.js/lowlight** (`src/lib/code-block-highlight.ts`, `src/lib/code-highlight.ts`); chat Markdown (`src/components/chat/markdown.tsx`) also uses `highlightCode` from `src/lib/code-highlight.ts`. Register new languages in `HIGHLIGHT_LANGUAGES` there (shared by both)
- **UI components**: Shadcn UI on **Base UI** (`@base-ui/react`, style `base-vega`, `src/components/ui/`, `components.json`); use the `render` prop instead of Radix `asChild`; add new ones via `bunx shadcn@latest add <name>`

## Conventions

- Path alias: `@/*` maps to `./src/*`
- Tailwind CSS **v4**: `@import "tailwindcss"`, `@plugin`, `@custom-variant`, `@theme inline` in `src/app/global.css` — do not use v3 `@tailwind` directives or `tailwind.config.*`
- Dark mode: `.dark` class on ancestor (via `@custom-variant dark`), managed by `next-themes`
- Style utilities: `cn()` from `@/lib/utils` (clsx + tailwind-merge)
- Form validation schemas must be defined in `src/lib/validation.ts` with Zod, not inline
- Post editor styles are SCSS modules (`src/components/post/*.module.scss`); everything else is Tailwind
- Render stored TipTap HTML only via `sanitizeHtml()` (`src/utils/sanitize.ts`) + `dangerouslySetInnerHTML` — it allow-lists tags and drops non-YouTube iframes; serialize JSON-LD with `toSafeJsonLd()`
- Resolve image paths via `getUrlImage()` / `getProfilePicture()` (`src/utils/getImage.ts`) — they prepend `NEXT_PUBLIC_STORAGE_URL`; don't hardcode the host
- Turbopack: `next.config.ts` sets `turbopack.root`; Next 16 runs Turbopack for dev/build — don't add `webpack` config
- Security headers for all routes are set in `next.config.ts` `headers()`; `next/image` `remotePatterns` are allow-listed there — add new image hosts there, not via `unoptimized`

## Environment

Copy `.env.local.example` to `.env.local`. The app runs against the **production** pilput.net APIs by default — there is no local backend. Required vars (defaults hardcoded in `src/utils/getConfig.ts`):

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Main backend API |
| `NEXT_PUBLIC_STORAGE_URL` | Storage/image base URL |
| `NEXT_PUBLIC_MAIN_URL` | App base URL |
| `NEXT_PUBLIC_DOMAIN` | Domain of the pre-HttpOnly cookies, only used to delete them |

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
