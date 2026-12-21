import { useEffect, useMemo, useState } from 'react'
import CakeArt, { flavourColour, CardArt } from './CakeArt.jsx'
import { useLang } from './i18n.jsx'
import { HeartBadge } from './Favorites.jsx'

const TYPES = ['entremet', 'tart', 'kolac', 'keks']
const PLURAL = { entremet: 'entremets', tart: 'tarts', kolac: 'kolaci', keks: 'keksi' }
// Fixed photos for category tiles.
const CATEGORY_PHOTO = { kolac: '/photos/category-kolac.webp', keks: '/photos/category-keks.webp' }
// Stand-in drawing for a category that has no recipes yet.
const PLACEHOLDERS = {
  kolac: {
    id: 'kolac-placeholder',
    title: 'Cake',
    type: 'kolac',
    tags: ['Chocolate', 'Vanilla'],
    components: [{ name: 'Sponge' }, { name: 'Cream' }, { name: 'Sponge' }, { name: 'Chocolate glaze' }],
  },
  // Drawn as a flat tart-like disc, which reads closer to a biscuit.
  keks: {
    id: 'keks-placeholder',
    title: 'Biscuit',
    type: 'tart',
    tags: ['Butter', 'Chocolate'],
    components: [{ name: 'Shortbread' }, { name: 'Chocolate' }],
  },
}
const PLACEHOLDER = PLACEHOLDERS.kolac
const normalize = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function Filters({ id, filters, set, tagCounts, typeCounts, onReset, canEdit }) {
  const { type, tags, made = 'any' } = filters
  const { t: tx, tr } = useLang()
  const toggleTag = (t) => set({ tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] })
  return (
    <div className="filter-groups">
      <fieldset>
        <legend>{tx('type')}</legend>
        {[
          ['all', tx('allRecipes')],
          ['entremet', tx('entremets')],
          ['tart', tx('tarts')],
          ['kolac', tx('kolaci')],
          ['keks', tx('keksi')],
        ].map(([v, label]) => (
          <label key={v} className="check">
            <input type="radio" name={`type-${id}`} checked={type === v} onChange={() => set({ type: v })} />
            <span>{label}</span>
            <em>{typeCounts[v]}</em>
          </label>
        ))}
      </fieldset>
      {canEdit && (
        <fieldset>
          <legend>{tx('journal')}</legend>
          {[
            ['any', tx('anyRecipe')],
            ['made', tx('madeOnes')],
            ['todo', tx('notYet')],
          ].map(([v, label]) => (
            <label key={v} className="check">
              <input type="radio" name={`made-${id}`} checked={made === v} onChange={() => set({ made: v })} />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
      )}
      <fieldset>
        <legend>{tx('flavour')}</legend>
        {tagCounts.map(([t, n]) => (
          <label key={t} className={'check' + (n === 0 && !tags.includes(t) ? ' off' : '')}>
            <input type="checkbox" checked={tags.includes(t)} onChange={() => toggleTag(t)} />
            <i className="dot" style={{ background: flavourColour(t) }} />
            <span>{tr(t)}</span>
            <em>{n}</em>
          </label>
        ))}
      </fieldset>
      <button className="btn-outline" onClick={onReset}>
        {tx('reset')}
      </button>
    </div>
  )
}

export default function RecipeList({ recipes, filters, setFilters, onOpen, canEdit, journal = {}, favIds }) {
  const { type, tags, query } = filters
  const made = canEdit ? filters.made || 'any' : 'any'
  const [sheet, setSheet] = useState(false)
  const { t: tx, tr } = useLang()
  const set = (patch) => setFilters({ ...filters, ...patch })
  const reset = () => setFilters({ type: 'all', tags: [], query: '', made: 'any' })

  useEffect(() => {
    document.body.style.overflow = sheet ? 'hidden' : ''
    return () => (document.body.style.overflow = '')
  }, [sheet])

  const typeCounts = useMemo(() => {
    const c = { all: recipes.length, entremet: 0, tart: 0, kolac: 0, keks: 0 }
    for (const r of recipes) c[r.type] = (c[r.type] || 0) + 1
    return c
  }, [recipes])

  const byType = useMemo(
    () =>
      recipes.filter(
        (r) =>
          (type === 'all' || r.type === type) &&
          (made === 'any' || (made === 'made') === Boolean(journal[r.id]?.made)),
      ),
    [recipes, type, made, journal],
  )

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
      const words = [r.title, tr(r.title), ...r.tags, ...r.tags.map(tr), ...r.components.flatMap((c) => [c.name, tr(c.name)])]
      const hay = normalize(words.filter(Boolean).join(' '))
      return q.split(/\s+/).every((w) => hay.includes(w))
    })
  }, [byType, tags, query, tr])

  const topFlavours = useMemo(() => {
    const total = new Map()
    for (const r of recipes) for (const t of r.tags) total.set(t, (total.get(t) || 0) + 1)
    return [...total.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12)
  }, [recipes])

  const sample = (t) => recipes.find((r) => r.type === t && r.tags.length > 1) || recipes.find((r) => r.type === t)
  const goIndex = (patch) => {
    setFilters({ type: 'all', tags: [], query: '', made: 'any', ...patch })
    document.getElementById('index')?.scrollIntoView({ behavior: 'smooth' })
  }
  const activeCount = (type !== 'all' ? 1 : 0) + (made !== 'any' ? 1 : 0) + tags.length

  return (
    <main>
      <section className="hero">
        <p className="eyebrow">{tx('eyebrow')}</p>
        <h1>
          {tx('heroA')}
          <br />
          <em>{tx('heroB')}</em>
        </h1>
        <p className="lede">{tx('lede', recipes.length)}</p>
      </section>

      <section className="categories" aria-label="Browse">
        {TYPES.map((t) => (
          <button key={t} className="category" onClick={() => goIndex({ type: t })}>
            <span className="category-art">
              {CATEGORY_PHOTO[t] || sample(t)?.photo ? (
                <img src={CATEGORY_PHOTO[t] || sample(t).photo} alt="" />
              ) : (
                <CakeArt recipe={sample(t) || PLACEHOLDERS[t] || PLACEHOLDER} square />
              )}
            </span>
            <span className="category-name">{tx(PLURAL[t])}</span>
            <span className="category-count">{tx('recipes', typeCounts[t])}</span>
          </button>
        ))}
      </section>

      <section className="flavours" aria-label={tx('browseFlavour')}>
        <h2 className="section-title">{tx('browseFlavour')}</h2>
        <div className="flavour-row">
          {topFlavours.map(([t, n]) => (
            <button key={t} className="flavour" onClick={() => goIndex({ tags: [t] })}>
              <span className="flavour-dot" style={{ background: flavourColour(t) }} />
              <span className="flavour-name">{tr(t)}</span>
              <span className="flavour-count">{n}</span>
            </button>
          ))}
        </div>
      </section>

      <section id="index" className="index">
        <div className="index-head">
          <div className="index-title">
            <h2 className="section-title">{tx('index')}</h2>
            {canEdit && (
              <a className="btn-solid small-btn" href="#/new">
                {tx('newRecipe')}
              </a>
            )}
          </div>
          <div className="search-row">
            <input
              className="search"
              type="search"
              placeholder={tx('search')}
              value={query}
              onChange={(e) => set({ query: e.target.value })}
            />
            <button className="btn-filter" onClick={() => setSheet(true)}>
              {tx('filter')}
              {activeCount > 0 && <span className="badge-count">{activeCount}</span>}
            </button>
          </div>
        </div>

        <div className="index-body">
          <aside className="sidebar">
            <Filters id="side" filters={filters} set={set} tagCounts={tagCounts} typeCounts={typeCounts} onReset={reset} canEdit={canEdit} />
          </aside>

          <div>
            <div className="result-bar">
              <span>{tx('recipes', results.length)}</span>
              <div className="active">
                {type !== 'all' && (
                  <button className="pill" onClick={() => set({ type: 'all' })}>
                    {tx(PLURAL[type])} ×
                  </button>
                )}
                {made !== 'any' && (
                  <button className="pill" onClick={() => set({ made: 'any' })}>
                    {made === 'made' ? tx('madeOnes') : tx('notYet')} ×
                  </button>
                )}
                {tags.map((t) => (
                  <button key={t} className="pill" onClick={() => set({ tags: tags.filter((x) => x !== t) })}>
                    {tr(t)} ×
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
                    <CardArt recipe={r} />
                    {journal[r.id]?.made && <span className="made-badge">✓ {tx('made')}</span>}
                    {favIds?.has(r.id) && <HeartBadge />}
                    <span className="card-kicker">
                      {tx(r.type)} · {tx('elements', r.components.length)}
                    </span>
                    <span className="card-title">{tr(r.title)}</span>
                    <span className="card-flavours">{r.tags.map(tr).join(' · ')}</span>
                  </a>
                </li>
              ))}
            </ul>
            {results.length === 0 && (
              <div className="empty">
                <p>{type !== 'all' && typeCounts[type] === 0 ? tx('emptyType') : tx('none')}</p>
                <button className="btn-outline" onClick={reset}>
                  {tx('reset')}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className={'sheet' + (sheet ? ' open' : '')} aria-hidden={!sheet}>
        <div className="sheet-backdrop" onClick={() => setSheet(false)} />
        <div className="sheet-panel" role="dialog" aria-label={tx('filterRecipes')}>
          <div className="sheet-head">
            <strong>{tx('filterRecipes')}</strong>
            <button className="link" onClick={() => setSheet(false)}>
              {tx('done')}
            </button>
          </div>
          <Filters id="sheet" filters={filters} set={set} tagCounts={tagCounts} typeCounts={typeCounts} onReset={reset} canEdit={canEdit} />
          <button className="btn-solid" onClick={() => setSheet(false)}>
            {tx('show', results.length)}
          </button>
        </div>
      </div>
    </main>
  )
}
