# Entremus Ultimus

A small, phone-friendly collection of entremet and tart recipes.

- Filter by type (entremet / tart) and by main ingredients (chips combine, so "Raspberry" + "Pistachio" shows recipes with both)
- Search by recipe or component name
- Each recipe is split into its components (crunch, mousse, glaze…) with ingredients and method side by side on desktop
- Tap an ingredient or step to tick it off while baking; optional "Keep screen on"

## Run locally

```bash
npm install
npm run dev
```

## Deploy (Netlify)

`netlify.toml` already sets the build: `npm run build`, publish `dist`, Node 22.
In Netlify: **Add new site → Import an existing project → GitHub → entremusultimus**, and accept the detected settings.

## Editing recipes

All recipes live in `src/data/recipes.json`. Each recipe has:

```json
{
  "id": "url-slug",
  "title": "…",
  "type": "entremet" | "tart",
  "servings": "10 people",
  "video": "https://… (optional)",
  "tags": ["Main", "ingredients"],
  "components": [
    { "name": "Mirror Glaze", "ingredients": ["…"], "steps": ["…"], "notes": ["…"] }
  ]
}
```

### Pictures

Photos live in `public/photos/` as WebP: `<id>.webp` (whole cake) and `<id>-cut.webp` (cross-section), linked from each recipe's `photo` and `photoCut` fields.
A recipe without `photo` falls back to an illustrated cross-section drawn from its elements (`src/CakeArt.jsx`).

An ingredient starting with `§` is shown as a small subheading (e.g. "§Dry ingredients").

## Languages

The app is in English by default, with a Croatian switch (EN | HR) in the header that is remembered on the device.
Interface text lives in `src/i18n.jsx`. Recipe text is translated through `src/data/recipes.hr.json`, which maps each
English string in `recipes.json` to its Croatian version and is loaded only when Croatian is picked. If you add or
edit a recipe, add the new English strings and their translations there too; anything missing falls back to English.
