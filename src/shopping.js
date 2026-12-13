// Builds one shopping list from every element of a recipe. Weighed ingredients
// (g, ml) with the same name are added up; gelatine sheets are added up too;
// everything else is listed once, with a count if it repeats.

const num = (s) => parseFloat(String(s).replace(',', '.'))
const fmt = (n, lang) => {
  const s = (Math.round(n * 100) / 100).toString()
  return lang === 'hr' ? s.replace('.', ',') : s
}
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

const cleanName = (s) =>
  s
    .replace(/\([^)]*\)?/g, ' ') // drop notes in brackets
    .replace(/\s[-–/]\s.*$/, '') // drop "- tip" tails
    .replace(/,.*$/, '') // drop ", room temperature" 
    .replace(/^(of|od)\s+/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:]+$/, '')
    .trim()

const GELATINE = /(gelatin|gelatine|želatin)/i

export function shoppingList(recipe, tr = (s) => s, lang = 'en') {
  const weighed = new Map() // key -> {name, unit, amount}
  const sheets = { amount: 0, label: null }
  const other = new Map() // label -> count

  for (const c of recipe.components || []) {
    for (const raw of c.ingredients || []) {
      if (!raw || raw.startsWith('§')) continue
      const line = tr(raw).trim()
      if (!line) continue

      const w = line.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l)\b\.?\s+(.+)$/i)
      if (w) {
        let amount = num(w[1])
        let unit = w[2].toLowerCase()
        if (unit === 'kg') (amount *= 1000), (unit = 'g')
        if (unit === 'l') (amount *= 1000), (unit = 'ml')
        const name = cleanName(w[3])
        if (name) {
          const key = unit + '|' + fold(name)
          const cur = weighed.get(key) || { name, unit, amount: 0 }
          cur.amount += amount
          weighed.set(key, cur)
          continue
        }
      }

      if (GELATINE.test(line)) {
        // "2 1/4 (2.25) gelatine sheets …" or "6 gelatine sheets …"
        const dec = line.match(/\((\d+(?:[.,]\d+)?)\)/)
        const lead = line.match(/^(\d+(?:[.,]\d+)?)\s/)
        const n = dec ? num(dec[1]) : lead ? num(lead[1]) : NaN
        if (!Number.isNaN(n)) {
          sheets.amount += n
          sheets.label ||= /želatin/i.test(line) ? 'listića želatine' : 'gelatine sheets'
          continue
        }
      }

      const label = line.replace(/\s+/g, ' ')
      other.set(label, (other.get(label) || 0) + 1)
    }
  }

  const items = [...weighed.values()]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((x) => ({ key: x.unit + x.name, amount: `${fmt(x.amount, lang)} ${x.unit}`, name: x.name }))
  if (sheets.amount) items.push({ key: 'gelatine', amount: fmt(sheets.amount, lang), name: sheets.label })
  for (const [label, n] of other) items.push({ key: 'o' + label, amount: n > 1 ? `${n}×` : '', name: label })
  return items
}
