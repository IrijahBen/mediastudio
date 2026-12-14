# Media Studio

Mediakit and Patcher merged into one Next.js app (App Router, TypeScript) with Postgres + Prisma.

- **Studio** – template-driven posts. Fill in the details, pick a size, download PNG / JPG / SVG, or every size in one ZIP.
- **Patcher** – upload a picture (or SVG), choose a patch shape, add the lettering to sew on it, get an embroidered preview and DST / EXP / PNG / SVG exports.
- **Library** – saved designs, patch projects and uploaded images.

## Run it

```bash
npm install                      # also copies fonts into public/fonts and runs prisma generate
cp .env.example .env             # set DATABASE_URL
npx prisma migrate dev --name init
npm run dev                      # http://localhost:3000
```

Uploaded images are written to `public/uploads` (`UPLOAD_DIR`) and recorded in the `Asset` table.
Uploads are served by `src/app/uploads/[name]/route.ts`, so they work in production even though they are added after the build. Point `UPLOAD_DIR` at an absolute folder outside the app (e.g. `/home/user/media-studio-uploads`) so redeploys never delete them. Hosts with a read-only or ephemeral filesystem (Vercel, most serverless) will not keep uploaded files; use a VPS/container with a persistent folder, or swap `src/lib/uploads.ts` for object storage.

## Formats

| id | size | for |
|---|---|---|
| portrait | 1080×1350 | Instagram / Facebook feed |
| square | 1080×1080 | Instagram, WhatsApp |
| story | 1080×1920 | Stories, Reels, TikTok |
| landscape | 1920×1080 | X, YouTube, LinkedIn |
| wide | 1200×630 | Link previews, Facebook, LinkedIn |

Every template lays itself out for portrait, square, tall and landscape; it is not a stretched copy.

## Templates

breaking (news), insight (dark editorial), announce, offer, agenda (events list / weekly schedule), speaker, statement, promo, checklist.
Modelled on the five reference sets you sent; the sample images themselves are not used.

Copy tips: `*stars*` highlight words, a new line starts a new line, and long text shrinks to fit (with a warning if it had to be cut).
The Naira sign (₦) and accented letters draw correctly.

## How it works

```
src/lib/studio     template engine: fields → SVG (no DOM, no React)
  templates/       one file per family; each exports { id, fields, themes, render(ctx) }
  typeset.ts       wrap + auto-fit + highlight
  fonts.ts         opentype.js outlines, latin + latin-ext (₦). Same look in preview, PNG and SVG
  render.ts        renderDesign(...) → { svg, warnings }
  images.ts        /uploads URL → data URL, so exports never depend on the network
  export.ts        PNG / JPG / SVG / ZIP
src/lib/patcher    original Patcher engine (digitizer, stitches, textured render, DST/EXP)
  compose.ts       NEW: picture + lettering details → patch SVG (text outlined, tagged data-live-text)
  source.ts        NEW: simplify/posterize a photo so it sews cleanly
src/app/api        assets (upload), designs, brands, patches
prisma/schema.prisma
```

### Add a template

Create `src/lib/studio/templates/mine.ts`, export a `Template`, add it to `templates/index.ts`. Use `c.k` for scale,
`c.shape` (`std` | `tall` | `wide`) to switch layout, `layout()/draw()` for text and `photo()` for images. The UI form is generated from `fields`.

## What changed from the two originals

- Mediakit's calendar-fed OTE schedule renderer was **not** ported (it depends on that calendar API and its SVG artwork). The `agenda` template covers schedules from typed details. Its vector-text and ZIP export approach is reused.
- Patcher's 156-patch BC library (Vite-specific loader, 29 MB) was left out; the 10 sample SVGs are included. The digitizer, stitch planner, renderer and DST/EXP writers are unchanged.
- State that lived in `localStorage` now lives in Postgres.

## Tests

`tests/` has browser harnesses (Playwright + esbuild): `build-engine.sh` then `node stress.mjs` / `node render-all.mjs`, and `build-app.sh` then `node e2e.mjs` which drives the real Studio and Patcher components.

## Deploy to Namecheap (cPanel Node.js)

1. Put a long random `AUTH_SECRET` in your local `.env` (and the same value on the server), then `npm install` and `npm run build`.
2. `npm run package` (Windows) creates `media-studio.zip` with the build, `server.js`, `prisma/` and `scripts/`.
3. Upload and extract it into a `media-studio` folder in the home directory, create the Node.js app with startup file `server.js`, set the environment variables from `.env.example`, then Run NPM Install and Restart.
4. Create the tables with `npm run db:deploy` and the first admin with `npm run create-admin` (or paste the SQL from `npm run admin-sql -- email password name` into phpPgAdmin).

## Phones

The layout adapts below 900px (stacked preview and controls) and below 700px (two-row header with a swipeable page menu, 44px touch targets, 16px form text so iOS does not zoom, two-column template picker).
# mediastudio
