// Draws an original, illustrated cross-section of each recipe from its
// components: base and crunch at the bottom, inserts inside the mousse,
// glaze on top, and fruit or flowers as decoration. Tarts get a pastry shell.
import { useLang } from './i18n.jsx'

const FLAVOURS = [
  [/oreo/i, '#3a312d'],
  [/white chocolate|zephyr|raffaello/i, '#f3e7d1'],
  [/ruby/i, '#e08a9b'],
  [/milk chocolate|lact|nutella|gold/i, '#8b5b3c'],
  [/dark chocolate|cocoa|cacao|brownie|black|chocolate/i, '#4e2c20'],
  [/red currant/i, '#b8263b'],
  [/raspberr/i, '#c73552'],
  [/strawberr|red velvet|valentine/i, '#d9485a'],
  [/cherr/i, '#9a1e35'],
  [/blueberr/i, '#55558f'],
  [/passion ?fruit|passionsfruit/i, '#efb02e'],
  [/mango/i, '#f2a03a'],
  [/orange/i, '#ec8a32'],
  [/pumpkin/i, '#d98236'],
  [/lemon|poppy/i, '#efd666'],
  [/lime/i, '#a9c45e'],
  [/pistachio/i, '#98ad62'],
  [/basil/i, '#76995a'],
  [/earl grey/i, '#a596a8'],
  [/banana/i, '#ecd27a'],
  [/peanut/i, '#c4955a'],
  [/coffee|espresso|tiramisu|kahlua/i, '#6e4632'],
  [/caramel|carmel|toffee|biscoff|salted/i, '#c98a3e'],
  [/gingerbread|spice|cinnamon/i, '#9a5a32'],
  [/hazelnut|praliné|praline|nougatine/i, '#a8754b'],
  [/walnut|pecan|macadamia/i, '#a06c45'],
  [/almond|frangipane|mazarin|joconde/i, '#e0c49b'],
  [/coconut|bounty/i, '#f6f1e6'],
  [/apple/i, '#dcc777'],
  [/carrot/i, '#e3893a'],
  [/cream cheese|cheesecake|mascarpone|chantilly/i, '#f6eee0'],
  [/vanilla|meringue|cream/i, '#f5ead2'],
]

export function flavourColour(text, fallback = '#e9d6bd') {
  for (const [re, c] of FLAVOURS) if (re.test(text)) return c
  return fallback
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
export const mix = (a, b, t) => {
  const A = hex(a), B = hex(b)
  return toHex(A.map((v, i) => v + (B[i] - v) * t))
}
const darker = (c, t = 0.25) => mix(c, '#2a1a12', t)
const lighter = (c, t = 0.4) => mix(c, '#ffffff', t)

function kind(name = '') {
  const n = name.toLowerCase()
  if (/decorat|assembl|collection|ribbon|spiral|straw|swirl|dots|spire|shell|rose|combine|procedure|notes|^$/.test(n) && !/glaze/.test(n)) return 'decor'
  if (/glaze|spray|coating|topping/.test(n)) return 'glaze'
  if (/crunch|crumble|feuilletine|nougatine|praliné|praline|crust|biscuit base|cookie base/.test(n)) return 'crunch'
  if (/pastry|sablée|sablee|shortcrust|tart/.test(n) && !/cream/.test(n)) return 'pastry'
  if (/cake|sponge|brownie|blondie|joconde|biscuit|mazarin|frangipane|lady ?fingers|base|meringue bases/.test(n)) return 'sponge'
  if (/mousse/.test(n)) return 'mousse'
  if (/meringue/.test(n)) return 'meringue'
  return 'insert' // ganache, cremeux, curd, gel, compote, jam, cream…
}

export function cakeModel(recipe) {
  const primary = flavourColour(recipe.tags.join(' ') + ' ' + recipe.title)
  const layers = recipe.components.map((c) => ({ name: c.name || '', kind: kind(c.name), colour: flavourColour(c.name || '', primary) }))
  return { primary, layers }
}

function Patterns({ id, layers }) {
  return (
    <defs>
      {layers.map((l, i) =>
        l.kind === 'crunch' ? (
          <pattern key={i} id={`${id}-p${i}`} width="14" height="12" patternUnits="userSpaceOnUse">
            <rect width="14" height="12" fill={l.colour} />
            <circle cx="3" cy="3" r="1.8" fill={darker(l.colour, 0.35)} />
            <circle cx="10" cy="8" r="1.4" fill={lighter(l.colour, 0.35)} />
            <circle cx="11" cy="2" r="1" fill={darker(l.colour, 0.2)} />
          </pattern>
        ) : l.kind === 'sponge' ? (
          <pattern key={i} id={`${id}-p${i}`} width="18" height="14" patternUnits="userSpaceOnUse">
            <rect width="18" height="14" fill={l.colour} />
            <circle cx="5" cy="4" r="1.6" fill={darker(l.colour, 0.12)} />
            <circle cx="13" cy="10" r="1.2" fill={darker(l.colour, 0.1)} />
          </pattern>
        ) : null,
      )}
      <linearGradient id={`${id}-shine`} x1="0" x2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.25" stopColor="#fff" stopOpacity="0.35" />
        <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
      </linearGradient>
      <radialGradient id={`${id}-bg`} cx="0.5" cy="0.35" r="0.75">
        <stop offset="0" stopColor="#fffdf9" />
        <stop offset="1" stopColor="#f3ebe1" />
      </radialGradient>
    </defs>
  )
}

const fillOf = (id, l, i) => (l.kind === 'crunch' || l.kind === 'sponge' ? `url(#${id}-p${i})` : l.colour)

function Flower({ x, y, r = 7, colour = '#ffffff' }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r * 0.9} cy={y + Math.sin((a * Math.PI) / 180) * r * 0.9} r={r * 0.62} fill={colour} />
      ))}
      <circle cx={x} cy={y} r={r * 0.42} fill="#f1c24b" />
    </g>
  )
}

function Decor({ recipe, top, cx, width, primary }) {
  const fruit = recipe.tags.find((t) => /Raspberry|Strawberry|Blueberry|Cherry|Red currant|Mango|Passion|Apple|Orange|Lemon|Lime/.test(t))
  const choc = recipe.tags.some((t) => /Chocolate|Coffee|Oreo/.test(t))
  const items = []
  const half = width / 2
  if (fruit) {
    const c = flavourColour(fruit)
    ;[-0.32, -0.12, 0.08, 0.26].forEach((p, i) =>
      items.push(<circle key={'f' + i} cx={cx + p * half * 2} cy={top - 9 - (i % 2) * 3} r={9 - (i % 2) * 2} fill={c} stroke={darker(c, 0.2)} strokeWidth="1" />),
    )
  }
  if (choc) {
    items.push(<path key="sh" d={`M${cx + half * 0.18} ${top - 2} l14 -46 l12 6 l-10 40 z`} fill={darker(primary, 0.45)} />)
  }
  items.push(<Flower key="fl1" x={cx - half * 0.55} y={top - 8} r={8} />)
  items.push(<Flower key="fl2" x={cx + half * 0.55} y={top - 7} r={6} colour={lighter(primary, 0.6)} />)
  return <g>{items}</g>
}

function Entremet({ id, recipe, model }) {
  const { layers, primary } = model
  const glaze = layers.find((l) => l.kind === 'glaze')
  const mousse = layers.filter((l) => l.kind === 'mousse')
  const mousseColour = mousse.length ? mousse[mousse.length - 1].colour : lighter(primary, 0.55)
  const glazeColour = glaze ? flavourColour(glaze.name, primary) : mix(mousseColour, primary, 0.5)
  const sponge = layers.map((l, i) => ({ ...l, i })).filter((l) => l.kind === 'sponge').slice(0, 1)
  const crunch = layers.map((l, i) => ({ ...l, i })).filter((l) => l.kind === 'crunch').slice(0, 1)
  const inserts = layers
    .map((l, i) => ({ ...l, i }))
    .filter((l) => l.kind === 'insert' || (l.kind === 'mousse' && mousse.length > 1 && l !== mousse[mousse.length - 1]))
    .slice(0, 4)

  const X = 62, W = 276, BOTTOM = 418, TOP = 196
  let y = BOTTOM
  const bands = []
  for (const s of sponge) { bands.push({ ...s, y: y - 40, h: 40, full: true }); y -= 40 }
  for (const c of crunch) { bands.push({ ...c, y: y - 18, h: 18, full: true }); y -= 18 }
  y -= 14
  const insertH = inserts.length ? Math.min(30, 120 / inserts.length) : 0
  for (const ins of inserts) { bands.push({ ...ins, y: y - insertH, h: insertH, full: false }); y -= insertH }

  return (
    <g>
      <ellipse cx="200" cy="436" rx="178" ry="22" fill="#000" opacity="0.06" />
      <ellipse cx="200" cy="428" rx="172" ry="18" fill="#fbf8f3" stroke="#e6ddd2" />
      {/* glaze shell */}
      <rect x={X - 7} y={TOP - 8} width={W + 14} height={BOTTOM - TOP + 8} rx="26" fill={glazeColour} />
      <rect x={X - 7} y={TOP - 8} width={W + 14} height={BOTTOM - TOP + 8} rx="26" fill={`url(#${id}-shine)`} />
      {/* cut face */}
      <rect x={X} y={TOP} width={W} height={BOTTOM - TOP} rx="20" fill={mousseColour} />
      <clipPath id={`${id}-face`}>
        <rect x={X} y={TOP} width={W} height={BOTTOM - TOP} rx="20" />
      </clipPath>
      <g clipPath={`url(#${id}-face)`}>
        {bands.map((b) =>
          b.full ? (
            <rect key={b.i} x={X} y={b.y} width={W} height={b.h} fill={fillOf(id, b, b.i)} />
          ) : (
            <rect key={b.i} x={X + 46} y={b.y} width={W - 92} height={b.h} fill={fillOf(id, b, b.i)} />
          ),
        )}
      </g>
      {/* drips */}
      {[0.12, 0.3, 0.7, 0.86].map((p, i) => (
        <path key={i} d={`M${X + W * p - 7} ${TOP - 2} q7 ${18 + (i % 2) * 10} 14 0 z`} fill={glazeColour} />
      ))}
      <Decor recipe={recipe} top={TOP - 8} cx={200} width={W} primary={primary} />
    </g>
  )
}

function Tart({ id, recipe, model }) {
  const { layers, primary } = model
  const pastry = '#d9a660'
  const fill = layers
    .map((l, i) => ({ ...l, i }))
    .filter((l) => ['sponge', 'crunch', 'insert'].includes(l.kind))
    .slice(0, 3)
  const topLayer = layers.find((l) => l.kind === 'meringue') || layers.find((l) => l.kind === 'mousse') || layers.find((l) => /cream|ganache/i.test(l.name))
  const L = 58, R = 342, TOPY = 300, BOT = 392
  const inner = { l: L + 16, r: R - 16, top: TOPY + 6, bot: BOT - 14 }
  const h = (inner.bot - inner.top) / Math.max(1, fill.length)
  const topColour = topLayer ? flavourColour(topLayer.name, lighter(primary, 0.4)) : lighter(primary, 0.3)
  const meringue = topLayer && topLayer.kind === 'meringue'
  const dollops = [-0.3, -0.1, 0.1, 0.3]

  return (
    <g>
      <ellipse cx="200" cy="414" rx="178" ry="22" fill="#000" opacity="0.06" />
      <ellipse cx="200" cy="406" rx="172" ry="18" fill="#fbf8f3" stroke="#e6ddd2" />
      {/* shell */}
      <path d={`M${L} ${TOPY} L${L + 8} ${BOT} Q${L + 10} ${BOT + 8} ${L + 20} ${BOT + 8} L${R - 20} ${BOT + 8} Q${R - 10} ${BOT + 8} ${R - 8} ${BOT} L${R} ${TOPY} Z`} fill={pastry} stroke={darker(pastry, 0.25)} strokeWidth="2" />
      <clipPath id={`${id}-in`}>
        <rect x={inner.l} y={inner.top} width={inner.r - inner.l} height={inner.bot - inner.top} rx="4" />
      </clipPath>
      <g clipPath={`url(#${id}-in)`}>
        <rect x={inner.l} y={inner.top} width={inner.r - inner.l} height={inner.bot - inner.top} fill={lighter(primary, 0.5)} />
        {fill.map((f, k) => (
          <rect key={f.i} x={inner.l} y={inner.bot - (k + 1) * h} width={inner.r - inner.l} height={h + 1} fill={fillOf(id, f, f.i)} />
        ))}
      </g>
      {/* topping */}
      {meringue ? (
        dollops.concat([-0.2, 0, 0.2]).map((p, i) => (
          <path key={i} d={`M${200 + p * 280 - 22} ${TOPY + 2} q22 ${-46 - (i % 3) * 8} 44 0 z`} fill="#fbf3e4" stroke="#d8a868" strokeWidth="2.5" />
        ))
      ) : (
        <>
          <path d={`M${L + 14} ${TOPY + 2} Q200 ${TOPY - 70} ${R - 14} ${TOPY + 2} Z`} fill={topColour} />
          <path d={`M${L + 14} ${TOPY + 2} Q200 ${TOPY - 70} ${R - 14} ${TOPY + 2} Z`} fill={`url(#${id}-shine)`} />
        </>
      )}
      <Decor recipe={recipe} top={meringue ? TOPY - 30 : TOPY - 32} cx={200} width={180} primary={primary} />
    </g>
  )
}

export function CardArt({ recipe }) {
  const { tr } = useLang()
  return (
    <span className="card-art">
      {recipe.photo ? (
        <>
          <img src={recipe.photo} alt={tr(recipe.title)} loading="lazy" />
          {recipe.photoCut && <img className="alt" src={recipe.photoCut} alt="" loading="lazy" />}
        </>
      ) : (
        <CakeArt recipe={recipe} />
      )}
    </span>
  )
}

export default function CakeArt({ recipe, className, square = false }) {
  const id = 'ca-' + recipe.id
  const model = cakeModel(recipe)
  return (
    <svg className={className} viewBox={square ? '0 100 400 400' : '0 0 400 500'} preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Illustrated cross-section of ${recipe.title}`}>
      <Patterns id={id} layers={model.layers} />
      <rect width="400" height="500" fill={mix(model.primary, '#fbf6ef', 0.82)} />
      <circle cx="200" cy="300" r="190" fill={mix(model.primary, '#ffffff', 0.9)} />
      {recipe.type === 'tart' ? <Tart id={id} recipe={recipe} model={model} /> : <Entremet id={id} recipe={recipe} model={model} />}
    </svg>
  )
}

// Swatches for the recipe page legend: the layers actually drawn.
export function layerLegend(recipe) {
  const { layers } = cakeModel(recipe)
  return layers.filter((l) => l.kind !== 'decor' && l.name).map((l) => ({ name: l.name, colour: l.colour, kind: l.kind }))
}
