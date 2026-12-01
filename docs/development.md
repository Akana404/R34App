# Development

Requires Node.js 20.9 or newer; CI and the Docker image use Node.js 24.

```sh
git clone https://github.com/Akana404/R34App.git && cd R34App
cp .env.example .env    # then fill in API_KEY and USER_ID
npm ci
npm run dev
```

`better-sqlite3` is a native module. If `npm ci` has to compile it, you need
Python 3 and a C++ toolchain (Debian: `build-essential python3`, Windows: Visual
Studio Build Tools).

Open [http://localhost:3000](http://localhost:3000). The SQLite file is created
on first run at `data/r34-browser.sqlite`.

The invariants behind the code are documented in [CLAUDE.md](../CLAUDE.md), the
upstream API in [RULE34_API.md](RULE34_API.md).

## Optional environment variables

Set these in `.env` when running from source:

- `DB_PATH` — where the SQLite file lives (default `data/r34-browser.sqlite`)
- `ALLOWED_DEV_ORIGIN` — IP of this machine on your LAN, to open the dev server from another device (e.g. `192.168.1.50`)

## Scripts

- `npm run dev` — dev server on port 3000
- `npm run build` — production build (includes the TypeScript check)
- `npm run start` — production server
- `npm run lint` — ESLint
- `npm test` — test suite (`npm run test:watch` to iterate, `npm run test:coverage` for coverage)

## Stack

| Area | Technology |
|---|---|
| Framework | Next.js 16 (App Router, TypeScript, Turbopack) |
| Styling | Tailwind CSS v4 |
| Data fetching | TanStack Query v5 (`useInfiniteQuery`) |
| Validation | Zod (API responses are untyped/inconsistent) |
| Tests | Vitest + Testing Library (jsdom) |

## Architecture

```
Browser (React UI, mirroring the server state in memory)
   │  /api/posts?tags=...&page=N        /api/state          (GET + POST)
   │  /api/autocomplete?q=...           /api/backup         (export + import)
   ▼                                       │
Next.js Route Handlers (localhost)    data/r34-browser.sqlite
   │  + api_key & user_id from .env
   ▼
api.rule34.xxx

Media (images/videos) is loaded by the browser directly from the rule34 CDN.
```

### Project structure

```
src/
  app/
    page.tsx                  # Browse: search bar + grid
    for-you/page.tsx          # For You: recommendation feed
    likes/page.tsx            # Liked posts
    layout.tsx                # Reads the state snapshot for the first render
    api/posts/route.ts        # Proxy: post search (dapi, json=1)
    api/autocomplete/route.ts # Proxy: tag autocomplete
    api/state/route.ts        # The stored state: snapshot + one mutation
    api/backup/route.ts       # Export (GET) and import (POST) as one JSON file
  lib/
    r34.ts                    # Server-side API client
    types.ts                  # Zod schemas + types
    state.ts                  # Shared row types and caps
    backup.ts                 # The backup format and its one parser
    log.ts                    # One-line server log events
    db.ts                     # SQLite handle + schema
    store.ts                  # Every read/write, caps enforced in SQL
    prefs.ts                  # Client mirror + the browser-local switches
    recommend.ts              # Taste profile + For You query builder
    rateLimit.ts              # 429 handling: lookup pause, no retries
    tagmeta.ts                # Per-tag category/count cache
  components/
    SearchBar.tsx             # Tag chips + autocomplete dropdown
    PostGrid.tsx              # Infinite scroll + per-page filter/rank
    MasonryColumns.tsx        # Column packing + lightbox owner
    Lightbox.tsx              # Fullscreen viewer
    ForYouFeed.tsx            # Recommendation feed page body
    LikesView.tsx             # Liked page body
    BackupControls.tsx        # Export / import buttons
    AppHeader.tsx / BottomNav.tsx / ControlSheet.tsx  # Shared chrome
```
