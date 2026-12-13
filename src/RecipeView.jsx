import { useEffect, useState } from 'react'
import CakeArt, { layerLegend, CardArt } from './CakeArt.jsx'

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

export default function RecipeView({ recipe, recipes, onOpen }) {
  // Ticked ingredients and steps, so she can keep her place while baking.
  const [done, setDone] = useState(() => new Set())
  const [awake, setAwake] = useState(false)
  const [view, setView] = useState('whole')
  useWakeLock(awake)
  const canWake = typeof navigator !== 'undefined' && 'wakeLock' in navigator
  useEffect(() => {
    setDone(new Set())
    setView('whole')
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
        <a href="#/">Recipes</a> <span>/</span> {recipe.type === 'tart' ? 'Tarts' : 'Entremets'}
      </div>

      <section className="recipe-hero">
        <div className="recipe-art">
          {recipe.photo ? (
            <>
              <img key={view + recipe.id} src={view === 'cut' && recipe.photoCut ? recipe.photoCut : recipe.photo} alt={recipe.title} />
              {recipe.photoCut && (
                <div className="art-tabs" role="tablist">
                  <button role="tab" aria-selected={view === 'whole'} className={view === 'whole' ? 'on' : ''} onClick={() => setView('whole')}>
                    Whole cake
                  </button>
                  <button role="tab" aria-selected={view === 'cut'} className={view === 'cut' ? 'on' : ''} onClick={() => setView('cut')}>
                    Cross-section
                  </button>
                </div>
              )}
            </>
          ) : (
            <>
              <CakeArt recipe={recipe} />
              <span className="art-caption">Cross-section illustration</span>
            </>
          )}
        </div>
        <div className="recipe-intro">
          <p className="eyebrow">{recipe.type === 'tart' ? 'Tart' : 'Entremet'}</p>
          <h1>{recipe.title}</h1>
          <p className="flavour-line">{recipe.tags.join(' · ')}</p>
          <dl className="facts">
            {recipe.servings && (
              <div>
                <dt>Serves</dt>
                <dd>{recipe.servings.split('(')[0].trim()}</dd>
              </div>
            )}
            <div>
              <dt>Elements</dt>
              <dd>{legend.length}</dd>
            </div>
          </dl>
          {recipe.servings.includes('(') && <p className="small">{recipe.servings}</p>}

          <h2 className="mini-title">Elements</h2>
          <ol className="legend">
            {recipe.components.map((c, i) =>
              c.name ? (
                <li key={i}>
                  <button onClick={() => jump(i)}>
                    <i style={{ background: legend.find((l) => l.name === c.name)?.colour || '#d9c9b8' }} />
                    <span className="num">{pad(numbered[i])}</span>
                    {c.name}
                  </button>
                </li>
              ) : null,
            )}
          </ol>

          <div className="tools">
            {recipe.video && (
              <a className="btn-outline" href={recipe.video} target="_blank" rel="noreferrer">
                Watch the video ↗
              </a>
            )}
            {canWake && (
              <label className="toggle">
                <input type="checkbox" checked={awake} onChange={(e) => setAwake(e.target.checked)} />
                <span className="track" />
                Keep screen on
              </label>
            )}
          </div>
        </div>
      </section>

      <p className="hint">Tap an ingredient or step to tick it off as you go.</p>

      {recipe.components.map((c, ci) => (
        <section key={ci} id={anchor(ci)} className="element">
          <header className="element-head">
            <span className="element-num">{c.name ? pad(numbered[ci]) : '—'}</span>
            <h2>{c.name || 'Before you start'}</h2>
          </header>
          <div className={'element-body' + (c.ingredients?.length && c.steps?.length ? ' split' : '')}>
            {c.ingredients?.length > 0 && (
              <div className="ingredients">
                {c.steps?.length > 0 && <h3>Ingredients</h3>}
                <ul>
                  {c.ingredients.map((ing, ii) => {
                    if (ing.startsWith('§'))
                      return (
                        <li key={ii} className="subhead">
                          {ing.slice(1)}
                        </li>
                      )
                    const key = `${ci}-i-${ii}`
                    return (
                      <li key={ii} className={done.has(key) ? 'done' : ''} onClick={() => toggle(key)}>
                        {ing}
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
            {c.steps?.length > 0 && (
              <div className="steps">
                {c.ingredients?.length > 0 && <h3>Method</h3>}
                <ol>
                  {c.steps.map((s, si) => {
                    const key = `${ci}-s-${si}`
                    return (
                      <li key={si} className={done.has(key) ? 'done' : ''} onClick={() => toggle(key)}>
                        {s}
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </div>
          {c.notes?.length > 0 && (
            <aside className="notes">
              {c.notes.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </aside>
          )}
        </section>
      ))}

      {related.length > 0 && (
        <section className="related">
          <h2 className="section-title">You might also like</h2>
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
                  <span className="card-kicker">{r.type === 'tart' ? 'Tart' : 'Entremet'}</span>
                  <span className="card-title">{r.title}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
