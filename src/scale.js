// Scales the amounts in recipe text. Only quantities are touched: the leading
// amount of an ingredient line, and any "N g" / "N ml" elsewhere in a line or
// step. Things like "1 sheet = 1.75 g", temperatures, times and sizes stay.

const FRACTIONS = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 }
const num = (s) => parseFloat(String(s).replace(',', '.'))

export function parseAmount(s) {
  s = s.trim()
  let m = s.match(/^(\d+)\s*([½¼¾⅓⅔])$/)
  if (m) return +m[1] + FRACTIONS[m[2]]
  if (FRACTIONS[s] != null) return FRACTIONS[s]
  m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/)
  if (m) return +m[1] + m[2] / m[3]
  m = s.match(/^(\d+)\/(\d+)$/)
  if (m) return m[1] / m[2]
  return num(s)
}

export function formatAmount(v, lang, unit) {
  let r
  if (unit === 'g' || unit === 'ml') r = v >= 10 ? Math.round(v) : Math.round(v * 10) / 10
  else r = Math.round(v * 100) / 100
  const s = String(r)
  return lang === 'hr' ? s.replace('.', ',') : s
}

const LEAD =
  /^(\d+\s+\d+\/\d+|\d+\s*[½¼¾⅓⅔]|\d+\/\d+|[½¼¾⅓⅔]|\d+(?:[.,]\d+)?)(?:\s*\((\d+(?:[.,]\d+)?)(?:\s*\w+)?\))?(?:\s*-\s*(\d+(?:[.,]\d+)?))?/
const WEIGHED = /(^|[^=\d\s]\s|\(|^\s*)(\d+(?:[.,]\d+)?)(\s?)(g|ml|kg|l)\b/gi

function scaleWeighed(text, f, lang) {
  return text.replace(WEIGHED, (all, pre, n, sp, unit) => {
    if (/=\s*$/.test(pre)) return all
    return pre + formatAmount(num(n) * f, lang, unit.toLowerCase()) + sp + unit
  })
}

// An ingredient line: scale its leading amount, then any g/ml inside it.
export function scaleIngredient(line, f, lang) {
  if (f === 1 || !line || line.startsWith('§')) return line
  const m = line.match(LEAD)
  if (!m) return scaleWeighed(line, f, lang)
  const after = line.slice(m[0].length)
  const unit = (after.match(/^\s*(g|ml|kg|l)\b/i) || [])[1]?.toLowerCase()
  // "1.5 (75 g) eggs": the bracket is the weight, not the same number again.
  const weight = m[0].match(/\(\d+(?:[.,]\d+)?\s*(?:g|ml)\)/i)
  if (weight) return `${formatAmount(parseAmount(m[1]) * f, lang)} ${scaleWeighed(weight[0], f, lang)}${scaleWeighed(after, f, lang)}`
  const value = m[2] ? num(m[2]) : parseAmount(m[1])
  let lead = formatAmount(value * f, lang, unit)
  if (m[3]) lead += '-' + formatAmount(num(m[3]) * f, lang, unit)
  // "150 g and 2 tbsp sugar": scale the second amount too.
  const rest = after.replace(
    /^(\s*(?:g|ml|kg|l)?\s*(?:and|plus|\+|i)\s+)(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)(?=\s*(?:tbsp|tsp|tablespoons?|teaspoons?|cups?|žlic|žličic))/i,
    (all, pre, n) => pre + formatAmount(parseAmount(n) * f, lang),
  )
  return lead + scaleWeighed(rest, f, lang)
}

// A method step: only g/ml amounts are scaled.
export function scaleStep(text, f, lang) {
  if (f === 1 || !text) return text
  return scaleWeighed(text, f, lang)
}

// The ring or mould size mentioned in the method (English or Croatian).
function baseRingSize(recipe) {
  const counts = new Map()
  const re = /(\d{1,2}(?:[.,]\d)?)\s?cm(?:\s+in)?\s+diameter|diameter\s+(?:of\s+)?(\d{1,2})\s?cm|Ø\s?(\d{1,2}(?:[.,]\d)?)|(\d{1,2}(?:[.,]\d)?)\s?cm\s+(?:u\s+)?promjer|(?:promjer|okrugl)[^\d.]{0,30}(\d{1,2}(?:[.,]\d)?)\s?cm/gi
  for (const c of recipe.components || [])
    for (const s of [...(c.steps || []), ...(c.ingredients || [])]) {
      for (const m of s.matchAll(re)) {
        const v = num(m[1] || m[2] || m[3] || m[4] || m[5])
        if (v >= 6 && v <= 45) counts.set(v, (counts.get(v) || 0) + 1)
      }
    }
  if (!counts.size) return null
  // The finished size: the largest one mentioned more than once, else the most common.
  const repeated = [...counts.entries()].filter(([, n]) => n > 1).map(([v]) => v)
  if (repeated.length) return Math.max(...repeated)
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0]
}

const RECT = /(\d{1,2}(?:[.,]\d)?)\s?(?:cm\s?)?[×x]\s?(\d{1,2}(?:[.,]\d)?)\s?cm/i
const rect = (m) => ({ shape: 'rect', w: Math.min(num(m[1]), num(m[2])), l: Math.max(num(m[1]), num(m[2])) })

// The tin the recipe is written for: the size given under servings ("35 × 20 cm
// tin", "23 cm tart tin"), else the one in the method. Null when none is given.
export function basePan(recipe) {
  const servings = (recipe.servings || '').split('(')[0]
  let m = servings.match(RECT)
  if (m) return rect(m)
  m = servings.match(/(\d{1,2}(?:[.,]\d)?)\s?cm/i)
  if (m) return { shape: 'round', d: num(m[1]) }
  const d = baseRingSize(recipe)
  if (d) return { shape: 'round', d }
  for (const c of recipe.components || [])
    for (const s of c.steps || []) if ((m = s.match(RECT))) return rect(m)
  return null
}
