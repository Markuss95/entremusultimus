import { useEffect, useMemo, useState } from 'react'
import CakeArt, { layerLegend, CardArt } from './CakeArt.jsx'
import { useLang } from './i18n.jsx'
import { Journal, ShoppingList, useBakes } from './RecipeExtras.jsx'
import { SaveToList } from './Favorites.jsx'
import { storeEnabled } from './store.js'
import { basePan, formatAmount, scaleIngredient, scaleStep } from './scale.js'
import { shoppingList } from './shopping.js'

const MULTIPLIERS = [0.5, 1, 1.5, 2, 3]
const multLabel = { 0.5: '½×', 1: '1×', 1.5: '1½×', 2: '2×', 3: '3×' }

const n = (v) => parseFloat(String(v).replace(',', '.'))
const area = (p) => (p.shape === 'rect' ? n(p.w) * n(p.l) : Math.PI * (n(p.d) / 2) ** 2)
const panKey = (p) => (p.shape === 'rect' ? `r${n(p.w)}x${n(p.l)}` : `c${n(p.d)}`)

function PanInput({ label, pan, onChange, t }) {
  const numField = (key, aria, caption) => (
    <label className="dim">
      <span className="dim-label">{caption}</span>
      <input
      type="number"
      inputMode="decimal"
      min="1"
      max="80"
      step="0.5"
      value={pan[key]}
      aria-label={aria}
      onChange={(e) => onChange({ ...pan, [key]: e.target.value })}
      />
    </label>
  )
  return (
    <div className="pan">
      <span className="pan-label">{label}</span>
      <div className="shape-toggle" role="group">
        {[
          ['round', t('round')],
          ['rect', t('rect')],
        ].map(([v, l]) => (
          <button key={v} className={pan.shape === v ? 'on' : ''} aria-pressed={pan.shape === v} onClick={() => onChange({ ...pan, shape: v })}>
            {v === 'round' ? '○' : '▭'} {l}
          </button>
        ))}
      </div>
      <div className="pan-dims">
        {pan.shape === 'round' ? (
          <>
            {numField('d', t('diameter'), t('diameterShort'))}
            <span className="small">cm</span>
          </>
        ) : (
          <>
            {numField('w', t('width'), t('widthShort'))}
            <span className="small">×</span>
            {numField('l', t('length'), t('lengthShort'))}
            <span className="small">cm</span>
          </>
        )}
      </div>
    </div>
  )
}

// One number to scale by. Cream, water and purées are listed partly in g and
// partly in ml; those weigh about the same, so they count together.
function measure(totals) {
  const by = Object.fromEntries(totals || [])
  if (by[''] && totals.length > 1) return null // "110 g + ½ egg" has no single total
  if (by.g && by.ml) return { unit: 'g / ml', total: by.g + by.ml }
  for (const u of ['g', 'ml', 'cup']) if (by[u]) return { unit: u, total: by[u] }
  if (by.tbsp) return { unit: 'tbsp', total: by.tbsp + (by.tsp || 0) / 3 }
  if (by['žlica']) return { unit: 'žlica', total: by['žlica'] + (by['žličica'] || 0) / 3 }
  for (const u of ['tsp', 'žličica', '']) if (by[u]) return { unit: u, total: by[u] }
  return null
}

// What she can scale by: every ingredient with a measurable amount, using the
// total across all elements. `raw` is the untranslated line, so the choice
// survives switching language.
function useMeasured(recipe, tr, lang) {
  return useMemo(
    () =>
      shoppingList(recipe, tr, lang)
        .map((i) => ({ ...i, ...measure(i.totals) }))
        .filter((i) => i.total > 0),
    [recipe, tr, lang],
  )
}

function Scaler({ recipe, scale, setScale, t, tr, lang }) {
  const measured = useMeasured(recipe, tr, lang)
  const [raw, setRaw] = useState('')
  const [have, setHave] = useState('')
  const chosen = raw ? measured.find((i) => i.raws.includes(raw)) : null

  const start = () => ({ shape: 'round', d: 16, w: 20, l: 30, ...basePan(recipe) })
  const base = panKey(start())
  const [from, setFrom] = useState(start)
  const [to, setTo] = useState(start)
  useEffect(() => {
    setFrom(start())
    setTo(start())
    setRaw('')
    setHave('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe.id, base])
  // Totals can group slightly differently per language; keep her amount exact.
  useEffect(() => {
    if (chosen && n(have) > 0) setScale(n(have) / chosen.total)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chosen?.total])
  const clearIngredient = () => {
    setRaw('')
    setHave('')
  }
  const pickIngredient = (key) => {
    const item = measured.find((i) => i.key === key)
    if (!item) return reset()
    setTo({ ...from })
    setRaw(item.raws[0])
    // Start from what the page shows now, ready to be overtyped.
    setHave(String(Math.round(item.total * scale * 100) / 100))
  }
  const changeHave = (v) => {
    setHave(v)
    if (n(v) > 0) setScale(n(v) / chosen.total)
  }
  const panActive = panKey(from) !== panKey(to)
  const pick = (f, tt) => {
    clearIngredient()
    setFrom(f)
    setTo(tt)
    const a = area(f)
    const b = area(tt)
    if (!(a > 0 && b > 0)) return
    setScale(panKey(f) === panKey(tt) ? 1 : Math.round((b / a) * 100) / 100)
  }
  const reset = () => {
    clearIngredient()
    setTo({ ...from })
    setScale(1)
  }
  const note = scale !== 1 && (
    <p className="small scaled-note">
      {t('scaledNote', formatAmount(scale, lang))}{' '}
      <button className="link" onClick={reset}>
        {t('original')}
      </button>
    </p>
  )
  return (
    <div className="scaler">
      <h2 className="mini-title">{t('scaleLabel')}</h2>
      <div className="scaler-row">
        {MULTIPLIERS.map((m) => (
          <button
            key={m}
            className={'chip' + (!panActive && scale === m ? ' on' : '')}
            onClick={() => {
              clearIngredient()
              setTo({ ...from })
              setScale(m)
            }}
          >
            {multLabel[m]}
          </button>
        ))}
      </div>
      {measured.length > 0 && (
        <>
          <p className="small pan-title" id="by-ingredient">{t('byIngredient')}</p>
          <div className="scaler-row by-ingredient">
            <select value={chosen?.key || ''} aria-labelledby="by-ingredient" onChange={(e) => pickIngredient(e.target.value)}>
              <option value="">{t('chooseIngredient')}</option>
              {measured.map((i) => (
                <option key={i.key} value={i.key}>
                  {i.name} ({i.amount})
                </option>
              ))}
            </select>
            {chosen && (
              <label className="have">
                <span className="small">{t('iHave')}</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={have}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => changeHave(e.target.value)}
                />
                <span className="small">{chosen.unit}</span>
              </label>
            )}
          </div>
          {chosen && note}
        </>
      )}
      <p className="small pan-title">{t('byPan')}</p>
      <div className="pans">
        <PanInput label={t('panFrom')} pan={from} onChange={(f) => pick(f, to)} t={t} />
        <span className="pan-arrow" aria-hidden="true">→</span>
        <PanInput label={t('panTo')} pan={to} onChange={(tt) => pick(from, tt)} t={t} />
      </div>
      {!chosen && note}
    </div>
  )
}

function scaleServings(text, f) {
  if (f === 1 || !text) return text
  return text.replace(/^(\d+)(?!\d|\s*(?:[×x]|cm))/, (n) => String(Math.max(1, Math.round(n * f))))
}

const PLURAL = { entremet: 'entremets', tart: 'tarts', kolac: 'kolaci', keks: 'keksi' }
const anchor = (i) => `c-${i}`
const pad = (n) => String(n).padStart(2, '0')

function useWakeLock(on) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock
    let cancelled = false
    const acquire = async () => {
      try {
        lock = await navigator.wakeLock.request('screen')
      } catch {
        /* not allowed right now */
      }
    }
    acquire()
    const onVisible = () => !cancelled && document.visibilityState === 'visible' && acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [on])
}

export default function RecipeView({ recipe, recipes, onOpen, canEdit, entry, user, lists = [], onSignIn }) {
  // Ticked ingredients and steps, so she can keep her place while baking.
  const [done, setDone] = useState(() => new Set())
  const [awake, setAwake] = useState(false)
  const [view, setView] = useState('whole')
  const { t, tr, lang } = useLang()
  const [scale, setScale] = useState(1)
  const bakes = useBakes(recipe.id, canEdit)
  const myBake = bakes[0]?.image
  useWakeLock(awake)
  const canWake = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  useEffect(() => {
    setDone(new Set())
    setView('whole')
    setScale(1)
  }, [recipe.id])

  const toggle = (key) =>
    setDone((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })

  const legend = layerLegend(recipe)
  const jump = (i) => document.getElementById(anchor(i))?.scrollIntoView({ behavior: 'smooth' })
  let n = 0
  const numbered = recipe.components.map((c) => (c.name ? ++n : null))

  const related = recipes
    .filter((r) => r.id !== recipe.id)
    .map((r) => ({ r, score: r.tags.filter((t) => recipe.tags.includes(t)).length + (r.type === recipe.type ? 0.5 : 0) }))
    .filter((x) => x.score >= 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.r)

  return (
    <main className="recipe">
      <div className="crumbs">
        <a href="#/">{t('crumbs')}</a> <span>/</span> {t(PLURAL[recipe.type] || 'entremets')}
      </div>

      <section className="recipe-hero">
        <div className="recipe-art">
          {view === 'mine' && myBake ? (
            <img key={'mine' + recipe.id} src={myBake} alt={t('myBake')} />
          ) : recipe.photo ? (
            <img key={view + recipe.id} src={view === 'cut' && recipe.photoCut ? recipe.photoCut : recipe.photo} alt={tr(recipe.title)} />
          ) : (
            <>
              <CakeArt recipe={recipe} />
              {!myBake && <span className="art-caption">{t('illustration')}</span>}
            </>
          )}
          {(recipe.photoCut || myBake) && (
            <div className="art-tabs" role="tablist">
              {[
                ['whole', recipe.photo ? t('whole') : t('illustration')],
                ...(recipe.photo && recipe.photoCut ? [['cut', t('cut')]] : []),
                ...(myBake ? [['mine', t('myBake')]] : []),
              ].map(([v, label]) => (
                <button key={v} role="tab" aria-selected={view === v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="recipe-intro">
          <p className="eyebrow">
            {t(recipe.type)}
            {entry?.made && <span className="made-inline">✓ {t('made')}</span>}
          </p>
          <h1>{tr(recipe.title)}</h1>
          <p className="flavour-line">{recipe.tags.map(tr).join(' · ')}</p>
          <dl className="facts">
            {recipe.servings && (
              <div>
                <dt>{t('serves')}</dt>
                <dd>{scaleServings(tr(recipe.servings).split('(')[0].trim(), scale)}</dd>
              </div>
            )}
            <div>
              <dt>{t('elementsLabel')}</dt>
              <dd>{legend.length}</dd>
            </div>
          </dl>
          {recipe.servings?.includes('(') && <p className="small">{tr(recipe.servings)}</p>}

          <h2 className="mini-title">{t('elementsLabel')}</h2>
          <ol className="legend">
            {recipe.components.map((c, i) =>
              c.name ? (
                <li key={i}>
                  <button onClick={() => jump(i)}>
                    <i style={{ background: legend.find((l) => l.name === c.name)?.colour || '#d9c9b8' }} />
                    <span className="num">{pad(numbered[i])}</span>
                    {tr(c.name)}
                  </button>
                </li>
              ) : null,
            )}
          </ol>

          <Scaler recipe={recipe} scale={scale} setScale={setScale} t={t} tr={tr} lang={lang} />

          <div className="tools">
            {storeEnabled && <SaveToList recipe={recipe} user={user} lists={lists} onSignIn={onSignIn} />}
            {canEdit && (
              <a className="btn-solid" href={`#/edit/${recipe.id}`}>
                {t('edit')}
              </a>
            )}
            {recipe.video && (
              <a className="btn-outline" href={recipe.video} target="_blank" rel="noreferrer">
                {t('video')}
              </a>
            )}
            {canWake && (
              <label className="toggle">
                <input type="checkbox" checked={awake} onChange={(e) => setAwake(e.target.checked)} />
                <span className="track" />
                {t('awake')}
              </label>
            )}
          </div>
        </div>
      </section>

      <p className="hint">{t('hint')}</p>

      {recipe.components.map((c, ci) => (
        <section key={ci} id={anchor(ci)} className="element">
          <header className="element-head">
            <span className="element-num">{c.name ? pad(numbered[ci]) : '—'}</span>
            <h2>{c.name ? tr(c.name) : t('before')}</h2>
          </header>
          <div className={'element-body' + (c.ingredients?.length && c.steps?.length ? ' split' : '')}>
            {c.ingredients?.length > 0 && (
              <div className="ingredients">
                {c.steps?.length > 0 && <h3>{t('ingredients')}</h3>}
                <ul>
                  {c.ingredients.map((ing, ii) => {
                    if (ing.startsWith('§'))
                      return (
                        <li key={ii} className="subhead">
                          {tr(ing).slice(1)}
                        </li>
                      )
                    const key = `${ci}-i-${ii}`
                    return (
                      <li key={ii} className={done.has(key) ? 'done' : ''} onClick={() => toggle(key)}>
                        {scaleIngredient(tr(ing), scale, lang)}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {c.steps?.length > 0 && (
              <div className="steps">
                {c.ingredients?.length > 0 && <h3>{t('method')}</h3>}
                <ol>
                  {c.steps.map((s, si) => {
                    const key = `${ci}-s-${si}`
                    return (
                      <li key={si} className={done.has(key) ? 'done' : ''} onClick={() => toggle(key)}>
                        {scaleStep(tr(s), scale, lang)}
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </div>
          {c.notes?.length > 0 && (
            <aside className="notes">
              {c.notes.map((note, i) => (
                <p key={i}>{tr(note)}</p>
              ))}
            </aside>
          )}
        </section>
      ))}

      <ShoppingList recipe={recipe} scale={scale} />

      {canEdit && <Journal recipe={recipe} entry={entry} bakes={bakes} />}

      {related.length > 0 && (
        <section className="related">
          <h2 className="section-title">{t('related')}</h2>
          <ul className="grid related-grid">
            {related.map((r) => (
              <li key={r.id}>
                <a
                  className="card"
                  href={`#/r/${r.id}`}
                  onClick={(e) => {
                    e.preventDefault()
                    onOpen(r.id)
                  }}
                >
                  <CardArt recipe={r} />
                  <span className="card-kicker">{t(r.type)}</span>
                  <span className="card-title">{tr(r.title)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
