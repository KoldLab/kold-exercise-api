# Kold Exercise API

A fast, developer-friendly exercise database API built with [Hono](https://hono.dev/),
serving the **public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db)**
dataset (~870 exercises with images, target muscles, equipment, and step-by-step
instructions). Powers the KoldGeneration Workout app.

## Data & license

- **Exercise data + images:** [free-exercise-db](https://github.com/yuhonas/free-exercise-db),
  released into the **public domain (Unlicense)**. Images are served directly from jsDelivr
  (`https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/...`).
- **API code:** AGPL-3.0.

Each record adds a derived `muscleGroup` (`chest | back | legs | shoulders | arms | core`)
on top of the upstream fields, mapped from the primary muscle.

## Endpoints

- `GET /api/v1/exercises` — list (paginated: `?offset=&limit=`)
- `GET /api/v1/exercises/search?q=` — search by name
- `GET /api/v1/exercises/filter?muscleGroup=chest&equipment=barbell&...` — filter
- `GET /api/v1/exercises/:id` — single exercise
- `GET /docs` — interactive API reference · `GET /swagger` — OpenAPI spec

## Develop

```bash
npm install
npm run dev      # tsx watch on src/server.ts
npm run build    # tsc && tsc-alias -> dist
npm start        # node dist/server.js
```

## Rebuild the dataset

The committed `src/data/exercises.json` is generated from free-exercise-db:

```bash
# grab the upstream dataset, then:
node scripts/build-from-free-exercise-db.mjs <path-to>/free-exercise-db/dist/exercises.json
npx prettier --write src/data/exercises.json
```
