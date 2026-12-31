# ЦЕНА ЖИЗНИ

Оригинальная русскоязычная 2D pixel-art narrative fighting/RPG по роману пользователя. Первая глава сейчас оформляется как полностью кинематографическое вступление до больничного клиффхэнгера.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- `pnpm --filter @workspace/price-of-life run test` — test the narrative game state
- `PORT=23112 BASE_PATH=/ pnpm --filter @workspace/price-of-life run build` — build the game artifact

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/last-realm/src/game/priceOfLife/types.ts` — state, events, scenes, and view contract.
- `artifacts/last-realm/src/game/priceOfLife/content.ts` — approved opening story text, family profiles, original food catalog, and skill definitions.
- `artifacts/last-realm/src/game/priceOfLife/engine.ts` — daily resources, home actions, economy, story flow, room movement, and versioned local saves.
- `artifacts/last-realm/src/game/priceOfLife/roomNavigation.ts` — connected home-room layouts, interactable locations, collision-aware pathfinding, and room portals.
- `artifacts/last-realm/src/game/priceOfLife/RoomNavigationScene.tsx` and `game-view.css` — original pixel-art room-map presentation, touch targets, route feedback, and responsive controls.
- `artifacts/last-realm/src/game/priceOfLife/SceneEffects.tsx` — optional WebGL atmospheric particles with a reduced-motion mode and graceful rendering fallback.
- `artifacts/last-realm/src/game/priceOfLife/GameView.tsx` — cinematic, dialogue, chapter-end, and playable screen composition.
- `artifacts/last-realm/src/App.tsx` — browser state, local save integration, and keyboard bindings.

## Architecture decisions

- The first chapter is a cinematic sequence with dialogue-only choices at school and dinner; choices may alter local reactions and flags, but never the required events or outcomes. Movement, combat, and daily-simulation actions remain unavailable during the cutscene.
- The approved sequence runs from family life through school bullying and defeat, dinner and boxing, one failed push-up, the home invasion, the family crisis, Kim's resistance and injury, sirens, Zeraff losing consciousness, his first hospital awakening, the doctor's explanation, a second loss of consciousness, and waking the next day.
- Keep all unapproved family outcomes open: do not reveal Kim's past or final fate, determine Ronda's exact outcome, settle either parent's survival, or identify who called for help.
- At the chapter-end screen, wait for further author approval; do not open a later gameplay chapter or invent its starting point.
- Room tap-navigation is an isolated, gated playable-mode capability: the Chapter 1 cutscene and chapter-end never enable it, new games start with it disabled, and `?preview=room-navigation` exists only in development until the author approves a gameplay point.
- The game has no backend; progress is stored locally in the browser.
- Scene rendering is original SVG/CSS pixel art with a small WebGL effects overlay. Material shading is stylized and procedural; this 2D renderer does not implement physically based 3D materials or a full 3D post-processing pipeline.

## Product

The first chapter allows only dialogue choices at established school and dinner conversations. Their response lines and flags persist locally, but they do not change the fixed school defeat, nighttime events, family ambiguity, or chapter end. Movement, combat, and daily simulation remain disabled during the cinematic intro. The chapter ends after Zeraff wakes in the hospital the following day.

## User preferences

- Replace the old game's content; do not add a parallel legacy mode.
- Use only free tools/resources and original or permissively licensed assets.
- Use only the approved novel events; do not invent connective plot, reveal Kim's past, settle either parent's survival, resolve Ronda's condition, or identify the caller.
- Do not start the novel's second chapter without explicit permission.
- Punch Club is only a reference for readable life-simulation pacing and planning; never copy its code, protected assets, text, cast, or story.

## Gotchas

- Preserve the author's exact character measurements and known story beats; keep unknown ages/causes unresolved.
- Preserve approved character designs: thin, weak gamer Зераф (9, 140 cm, 30 kg); light-skinned athletic Ким (185 cm, 85 kg, glasses, ordinary haircut, limp, neck/body scars, work tuxedo, and a separate shirtless-shorts outfit only for an approved home-fight scene); blonde bob-haired Мишель (about 38, 165 cm); thin, braided, glasses-wearing Ронда (14, 150 cm).
- Keep five distinct masked former-fighter silhouettes in dark sportswear: #1 180/80, #2 175/75, #3 190/100, #4 185/90, #5 188/85 (cm/kg). Do not invent names or weapon types.
- Zeraff begins at age nine. Tie later body models, age-appropriate dialogue, and physical/stat changes to author-approved time jumps only; do not invent later ages, measurements, or voice styles.
- Show Zeraff's school defeat as a fixed cinematic event; the nine-year-old is weak and cannot win against older opponents.
- Keep optional household/economy actions outside canonical dialogue; do not invent further plot to support gameplay systems.
- The artifact directory slug is still `last-realm` for Replit routing; it is not the game's title or story.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
