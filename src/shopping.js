// Builds one shopping list from every element of a recipe: one line per
// ingredient, with every amount for it added up ("250 g + 227 g" → 477 g).
import { formatAmount, parseAmount } from './scale.js'

// Unit words, mapped to one spelling.
const UNITS = [
  [/^(kg|kilograms?|kilogrami?)$/i, 'kg'],
  [/^(g|gr|grams?|grama?)$/i, 'g'],
  [/^(l|litres?|liters?|litara?)$/i, 'l'],
  [/^(ml|millilitres?|milliliters?|mililitara?)$/i, 'ml'],
  [/^(dl|decilitres?|deciliters?)$/i, 'dl'],
  [/^(tbsp|tbs|tablespoons?)$/i, 'tbsp'],
  [/^(tsp|teaspoons?)$/i, 'tsp'],
  [/^(cups?)$/i, 'cup'],
  [/^(pinch(es)?)$/i, 'pinch'],
  [/^(žlic[aei])$/i, 'žlica'],
  [/^(žličic[aei])$/i, 'žličica'],
  [/^(prstohvata?)$/i, 'prstohvat'],
]
const unitOf = (w) => (UNITS.find(([re]) => re.test(w)) || [])[1]

const AMOUNT = String.raw`(?:\d+\s+\d+\/\d+|\d+\s*[½¼¾⅓⅔]|\d+\/\d+|[½¼¾⅓⅔]|\d+(?:[.,]\d+)?)`
const LEAD = new RegExp(String.raw`^(?:(a|an|one|jedan|jedna)\s+(?!little\b|few\b|bit\b)|(${AMOUNT})(?:\s*\((\d+(?:[.,]\d+)?)\))?(?:\s*-\s*\d+(?:[.,]\d+)?)?\s*)`, 'i')
const MORE = new RegExp(String.raw`^\s*(?:and|plus|\+|i)\s+(${AMOUNT})\s*([^\s\d]+)\s+`, 'i')

// Words that describe how an ingredient is prepared, not what to buy.
const PREP =
  /\b(diced|chilled|cold|soft(ened)?|melted|room temperature|at room temperature|freshly|squeezed|toasted|sifted|(finely|roughly|coarsely|semi)[- ]?chopped|chopped|grated|large|medium|small|whole|cut in(to)? cubes|cubed|plus extra for dusting|for dusting|ripe|sobne temperature|(mekan|hladn|otopljen|rastopljen|omekšal|naribane?|naribanog|svjež)\w*|(grubo|sitno|srednje) nasjeckan\w*|nasjeckan\w*)\b/gi

const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function cleanName(s) {
  return s
    .replace(/\([^)]*\)?/g, ' ')
    .replace(/\s[-–/]\s.*$/, '')
    .replace(/,.*$/, '')
    .replace(/^(of|od)\s+/i, '')
    .replace(PREP, ' ')
    .replace(/\s+(and|i)\s*$/i, '')
    .replace(/\s+/g, ' ')
    .replace(/[.,;:]+$/, '')
    .trim()
}

const singular = (w) => (w.length > 3 && /ies$/.test(w) ? w.slice(0, -3) + 'y' : w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w)

function keyOf(name, lang) {
  const f = fold(name)
  if (/gelatin|zelatin/.test(f)) return 'gelatine'
  return f
    .replace(/^(of|od)\s+/, '')
    .split(' ')
    // Croatian endings change with number and case (mahuna / mahune), so compare stems.
    .map((w) => (lang === 'hr' ? w.replace(/[aeiou]+$/, '') : singular(w)))
    .join(' ')
}

// "2 1/4 (2.25) …", "1½ …", "3 …" → a number, or null.
function readAmount(m) {
  if (m[1]) return 1
  if (m[3]) return parseFloat(m[3].replace(',', '.'))
  if (m[2]) return parseAmount(m[2])
  return null
}

function parseLine(line) {
  line = line.replace(/^[-–•]\s*/, '')
  // "pinch of salt", "prstohvat soli": a unit with no number means one.
  const first = line.match(/^(veliki\s+)?([^\s\d]+)\s/i)
  if (first && unitOf(first[2])) line = '1 ' + line.replace(/^veliki\s+/i, '')
  const m = line.match(LEAD)
  if (!m || (!m[1] && !m[2])) return null
  let value = readAmount(m)
  let rest = line.slice(m[0].length)
  const parts = []
  let w = rest.match(/^([^\s\d]+)\s+/)
  let unit = w && unitOf(w[1])
  if (unit) rest = rest.slice(w[0].length).replace(new RegExp('^' + w[1] + '\\s+', 'i'), '')
  if (/^cm\b/i.test(rest) || (!unit && /^cm$/i.test(w?.[1] || ''))) return 'skip'
  if (unit === 'dl') (value *= 100), (unit = 'ml')
  if (unit === 'kg') (value *= 1000), (unit = 'g')
  if (unit === 'l') (value *= 1000), (unit = 'ml')
  parts.push([unit || '', value])
  // "150 g and 2 tbsp sugar"
  const more = rest.match(MORE)
  if (more && unitOf(more[2])) {
    parts.push([unitOf(more[2]), parseAmount(more[1])])
    rest = rest.slice(more[0].length)
  }
  rest = rest.replace(/^(of|od)\s+/i, '')
  const name = cleanName(rest)
  if (!name || /^[\d.,\s]+$/.test(name) || parts.some(([, v]) => !(v > 0))) return null
  return { name, parts }
}

const UNIT_ORDER = ['g', 'ml', 'kg', 'l', 'cup', 'tbsp', 'žlica', 'tsp', 'žličica', 'pinch', 'prstohvat', '']

export function shoppingList(recipe, prep = (s) => s, lang = 'en') {
  const groups = new Map() // key -> {names: Map(name -> count), totals: Map(unit -> sum), lines}
  const other = new Map()

  for (const c of recipe.components || []) {
    for (const raw of c.ingredients || []) {
      if (!raw || raw.startsWith('§')) continue
      const line = prep(raw).trim().replace(/\s+/g, ' ')
      if (!line) continue
      const p = parseLine(line)
      if (p === 'skip') continue
      if (!p) {
        // Notes and tips that sit among the ingredients are not things to buy.
        if (line.includes(': ') || line.length > 60 || /^\d/.test(line)) continue
        other.set(line, (other.get(line) || 0) + 1)
        continue
      }
      const key = keyOf(p.name, lang)
      const g = groups.get(key) || { names: new Map(), totals: new Map(), raws: [], lines: 0, gelatine: key === 'gelatine' }
      g.names.set(p.name, (g.names.get(p.name) || 0) + 1)
      for (const [u, v] of p.parts) g.totals.set(u, (g.totals.get(u) || 0) + v)
      g.raws.push(raw)
      g.lines++
      groups.set(key, g)
    }
  }

  const items = []
  for (const [key, g] of groups) {
    let name = [...g.names.keys()].sort((a, b) => b.length - a.length)[0]
    if (g.gelatine) name = lang === 'hr' ? 'listići želatine' : 'gelatine sheets'
    const totals = [...g.totals.entries()].sort((a, b) => UNIT_ORDER.indexOf(a[0]) - UNIT_ORDER.indexOf(b[0]))
    const amount = totals
      .map(([u, v]) => {
        const n = formatAmount(v, lang, u)
        return u ? `${n} ${u}` : n
      })
      .join(' + ')
    items.push({ key, amount, name, count: g.lines, totals, raws: g.raws })
  }
  items.sort((a, b) => a.name.localeCompare(b.name, lang))
  for (const [label, n] of other) items.push({ key: 'o' + label, amount: n > 1 ? `${n}×` : '', name: label, count: n })
  return items
}
