import { useEffect, useMemo, useState } from 'react'
import CakeArt, { flavourColour } from './CakeArt.jsx'

const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const TYPE_LABEL = { entremet: 'Entremet', tart: 'Tart' }

function Filters({ id, filters, set, tagCounts, typeCounts, onReset }) {
  const { type, tags } = filters
  const toggleTag = (t) => set({ tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] })
  return (
    <div className="filter-groups">
      <fieldset>
        <legend>Type</legend>
        {[
          ['all', 'All recipes'],
          ['entremet', 'Entremets'],
          ['tart', 'Tarts'],
        ].map(([v, label]) => (
          <label key={v} className="check">
            <input type="radio" name={`type-${id}`} checked={type === v} onChange={() => set({ type: v })} />
            <span>{label}</span>
            <em>{typeCounts[v]}</em>
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Flavour</legend>
        {tagCounts.map(([t, n]) => (
          <label key={t} className={'check' + (n === 0 && !tags.includes(t) ? ' off' : '')}>
            <input type="checkbox" checked={tags.includes(t)} onChange={() => toggleTag(t)} />
            <i className="dot" style={{ background: flavourColour(t) }} />
            <span>{t}</span>
            <em>{n}</em>
          </label>
        ))}
      </fieldset>
      <button className="btn-outline" onClick={onReset}>
        Reset filters
      </button>
    </div>
  )
}

export default function RecipeList({ recipes, filters, setFilters, onOpen }) {
  const { type, tags, query } = filters
  const [sheet, setSheet] = useState(false)
  const set = (patch) => setFilters({ ...filters, ...patch })
  const reset = () => setFilters({ type: 'all', tags: [], query: '' })

  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : ''
    return () => (document.body.style.overflow = '')
  }, [sheet])

  const typeCounts = useMemo(() => {
    const c = { all: recipes.length, entremet: 0, tart: 0 }
    for (const r of recipes) c[r.type]++
    return c
  }, [recipes])

  const byType = useMemo(() => recipes.filter((r) => type === 'all' || r.type === type), [recipes, type])

  // Flavour counts reflect the type and the flavours already picked.
  const tagCounts = useMemo(() => {
    const all = new Map()
    for (const r of recipes) for (const t of r.tags) all.set(t, 0)
    for (const r of byType) if (tags.every((t) => r.tags.includes(t))) for (const t of r.tags) all.set(t, all.get(t) + 1)
    const total = new Map()
    for (const r of recipes) for (const t of r.tags) total.set(t, (total.get(t) || 0) + 1)
    return [...all.entries()].sort((a, b) => total.get(b[0]) - total.get(a[0]) || a[0].localeCompare(b[0]))
  }, [recipes, byType, tags])

  const results = useMemo(() => {
    const q = normalize(query.trim())
    return byType.filter((r) => {
      if (!tags.every((t) => r.tags.includes(t))) return false
      if (!q) return true
      const hay = normalize(r.title + ' ' + r.tags.join(' ') + ' ' + r.components.map((c) => c.name).join(' '))
      return q.split(/\s+/).every((w) => hay.includes(w))
    })
  }, [byType, tags, query])

  const topFlavours = useMemo(() => {
    const total = new Map()
    for (const r of recipes) for (const t of r.tags) total.set(t, (total.get(t) || 0) + 1)
    return [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  }, [recipes])

  const sample = (t) => recipes.find((r) => r.type === t && r.tags.length > 1) || recipes.find((r) => r.type === t)
  const goIndex = (patch) => {
    setFilters({ type: 'all', tags: [], query: '', ...patch })
    document.getElementById('index')?.scrollIntoView({ behavior: 'smooth' })
  }
  const activeCount = (type !== 'all' ? 1 : 0) + tags.length

  return (
    <main>
      <section className="hero">
        <p className="eyebrow">The recipe collection</p>
        <h1>
          Entremets &amp; tarts,
          <br />
          <em>layer by layer</em>
        </h1>
        <p className="lede">
          {recipes.length} recipes for glazed entremets, petit gâteaux and tarts, with every element written out step by step.
        </p>
      </section>

      <section className="categories" aria-label="Browse">
        {['entremet', 'tart'].map((t) => (
          <button key={t} className="category" onClick={() => goIndex({ type: t })}>
            <span className="category-art">
              <CakeArt recipe={sample(t)} square />
            </span>
            <span className="category-name">{t === 'tart' ? 'Tarts' : 'Entremet cakes'}</span>
            <span className="category-count">{typeCounts[t]} recipes</span>
          </button>
        ))}
      </section>

      <section className="flavours" aria-label="Browse by flavour">
        <h2 className="section-title">Browse by flavour</h2>
        <div className="flavour-row">
          {topFlavours.map(([t, n]) => (
            <button key={t} className="flavour" onClick={() => goIndex({ tags: [t] })}>
              <span className="flavour-dot" style={{ background: flavourColour(t) }} />
              <span className="flavour-name">{t}</span>
              <span className="flavour-count">{n}</span>
            </button>
          ))}
        </div>
      </section>

      <section id="index" className="index">
        <div className="index-head">
          <h2 className="section-title">Recipe index</h2>
          <div className="search-row">
            <input
              className="search"
              type="search"
              placeholder="Search recipes or elements…"
              value={query}
              onChange={(e) => set({ query: e.target.value })}
            />
            <button className="btn-filter" onClick={() => setSheet(true)}>
              Filter{activeCount > 0 && <span className="badge-count">{activeCount}</span>}
            </button>
          </div>
        </div>

        <div className="index-body">
          <aside className="sidebar">
            <Filters id="side" filters={filters} set={set} tagCounts={tagCounts} typeCounts={typeCounts} onReset={reset} />
          </aside>

          <div>
            <div className="result-bar">
              <span>
                {results.length} {results.length === 1 ? 'recipe' : 'recipes'}
              </span>
              <div className="active">
                {type !== 'all' && (
                  <button className="pill" onClick={() => set({ type: 'all' })}>
                    {type === 'tart' ? 'Tarts' : 'Entremets'} ×
                  </button>
                )}
                {tags.map((t) => (
                  <button key={t} className="pill" onClick={() => set({ tags: tags.filter((x) => x !== t) })}>
                    {t} ×
                  </button>
                ))}
              </div>
            </div>

            <ul className="grid">
              {results.map((r) => (
                <li key={r.id}>
                  <a
                    className="card"
                    href={`#/r/${r.id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      onOpen(r.id)
                    }}
                  >
                    <span className="card-art">
                      <CakeArt recipe={r} />
                    </span>
                    <span className="card-kicker">
                      {TYPE_LABEL[r.type]} · {r.components.length} elements
                    </span>
                    <span className="card-title">{r.title}</span>
                    <span className="card-flavours">{r.tags.join(' · ')}</span>
                  </a>
                </li>
              ))}
            </ul>
            {results.length === 0 && (
              <div className="empty">
                <p>No recipe matches all of these filters.</p>
                <button className="btn-outline" onClick={reset}>
                  Reset filters
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className={'sheet' + (sheet ? ' open' : '')} aria-hidden={!sheet}>
        <div className="sheet-backdrop" onClick={() => setSheet(false)} />
        <div className="sheet-panel" role="dialog" aria-label="Filters">
          <div className="sheet-head">
            <strong>Filter recipes</strong>
            <button className="link" onClick={() => setSheet(false)}>
              Done
            </button>
          </div>
          <Filters id="sheet" filters={filters} set={set} tagCounts={tagCounts} typeCounts={typeCounts} onReset={reset} />
          <button className="btn-solid" onClick={() => setSheet(false)}>
            Show {results.length} {results.length === 1 ? 'recipe' : 'recipes'}
          </button>
        </div>
      </div>
    </main>
  )
}
