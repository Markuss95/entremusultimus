import { useEffect, useState } from 'react'

const anchor = (i) => `c-${i}`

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

export default function RecipeView({ recipe }) {
  // Ticked ingredients and steps, so she can keep her place while baking.
  const [done, setDone] = useState(() => new Set())
  const [awake, setAwake] = useState(false)
  useWakeLock(awake)
  const canWake = typeof navigator !== 'undefined' && 'wakeLock' in navigator

  const toggle = (key) =>
    setDone((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })

  const named = recipe.components.map((c, i) => ({ ...c, i })).filter((c) => c.name)

  return (
    <div className="page recipe">
      <nav className="topbar">
        <a className="back" href="#/">
          ← All recipes
        </a>
        {canWake && (
          <label className="wake">
            <input type="checkbox" checked={awake} onChange={(e) => setAwake(e.target.checked)} />
            Keep screen on
          </label>
        )}
      </nav>

      <header className="recipe-head">
        <span className={'badge ' + recipe.type}>{recipe.type === 'tart' ? 'Tart' : 'Entremet'}</span>
        <h1>{recipe.title}</h1>
        {recipe.servings && <p className="servings">Serves: {recipe.servings}</p>}
        <div className="card-tags">
          {recipe.tags.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        {recipe.video && (
          <p>
            <a href={recipe.video} target="_blank" rel="noreferrer">
              Watch the video ↗
            </a>
          </p>
        )}
      </header>

      {named.length > 1 && (
        <nav className="toc" aria-label="Components">
          {named.map((c) => (
            <a key={c.i} href={`#${anchor(c.i)}`} onClick={(e) => {
              e.preventDefault()
              document.getElementById(anchor(c.i))?.scrollIntoView({ behavior: 'smooth' })
            }}>
              {c.name}
            </a>
          ))}
        </nav>
      )}

      {recipe.components.map((c, ci) => (
        <section key={ci} id={anchor(ci)} className="component">
          <h2>{c.name || 'Notes'}</h2>
          <div className="component-body">
            {c.ingredients?.length > 0 && (
              <div className="ingredients">
                {c.steps?.length > 0 && <h3>Ingredients</h3>}
                <ul>
                  {c.ingredients.map((ing, ii) => {
                    if (ing.startsWith('§')) return <li key={ii} className="subhead">{ing.slice(1)}</li>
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
            <div className="notes">
              {c.notes.map((n, ni) => (
                <p key={ni}>{n}</p>
              ))}
            </div>
          )}
        </section>
      ))}

      <footer className="recipe-foot">
        <a className="back" href="#/">
          ← All recipes
        </a>
        <span className="hint">Tap an ingredient or step to tick it off.</span>
      </footer>
    </div>
  )
}
