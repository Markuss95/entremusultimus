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

Each recipe gets an illustrated cross-section drawn from its elements (base, crunch, inserts, mousse, glaze) in flavour colours, so no photos are needed.
To use a real photo instead, put it in `public/photos/` and add `"photo": "/photos/<file>.jpg"` to that recipe. A 4:5 portrait crop looks best.

An ingredient starting with `§` is shown as a small subheading (e.g. "§Dry ingredients").
