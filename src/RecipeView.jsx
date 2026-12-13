import { useEffect, useState } from 'react'
import CakeArt, { layerLegend, CardArt } from './CakeArt.jsx'
import { useLang } from './i18n.jsx'
import { Journal, ShoppingList, useBakes } from './RecipeExtras.jsx'
import { baseRingSize, scaleIngredient, scaleStep } from './scale.js'

const MULTIPLIERS = [0.5, 1, 1.5, 2, 3]
const RINGS = [6, 6.5, 7, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28]
const multLabel = { 0.5: '½×', 1: '1×', 1.5: '1½×', 2: '2×', 3: '3×' }

function Scaler({ recipe, scale, setScale, t }) {
  const base = baseRingSize(recipe)
  const [ring, setRing] = useState(() => ({ from: base || 16, to: base || 16 }))
  useEffect(() => setRing({ from: base || 16, to: base || 16 }), [recipe.id, base])
  const pickRing = (next) => {
    setRing(next)
    setScale(Math.round((next.to / next.from) ** 2 * 100) / 100)
  }
  const sizes = [...new Set([...RINGS, ring.from, ring.to])].sort((a, b) => a - b)
  const ringActive = ring.from !== ring.to
  return (
    <div className="scaler">
      <h2 className="mini-title">{t('scaleLabel')}</h2>
      <div className="scaler-row">
        {MULTIPLIERS.map((m) => (
          <button
            key={m}
            className={'chip' + (!ringActive && scale === m ? ' on' : '')}
            onClick={() => {
              setRing({ from: ring.from, to: ring.from })
              setScale(m)
            }}
          >
            {multLabel[m]}
          </button>
        ))}
      </div>
      <div className="scaler-row ring">
        <span className="small">{t('byRing')}</span>
        <select value={ring.from} onChange={(e) => pickRing({ ...ring, from: +e.target.value })} aria-label="from">
          {sizes.map((s) => (
            <option key={s} value={s}>
              {String(s).replace('.', ',')} cm
            </option>
          ))}
        </select>
        <span aria-hidden="true">→</span>
        <select value={ring.to} onChange={(e) => pickRing({ ...ring, to: +e.target.value })} aria-label="to">
          {sizes.map((s) => (
            <option key={s} value={s}>
              {String(s).replace('.', ',')} cm
            </option>
          ))}
        </select>
      </div>
      {scale !== 1 && (
        <p className="small scaled-note">
          {t('scaledNote', scale)}{' '}
          <button
            className="link"
            onClick={() => {
              setRing({ from: ring.from, to: ring.from })
              setScale(1)
            }}
          >
            {t('original')}
          </button>
        </p>
      )}
    </div>
  )
}

function scaleServings(text, f) {
  if (f === 1 || !text) return text
  return text.replace(/^(\d+)/, (n) => String(Math.max(1, Math.round(n * f))))
}

const PLURAL = { entremet: 'entremets', tart: 'tarts', kolac: 'kolaci' }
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

export default function RecipeView({ recipe, recipes, onOpen, canEdit, entry }) {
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

          <Scaler recipe={recipe} scale={scale} setScale={setScale} t={t} />

          <div className="tools">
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
