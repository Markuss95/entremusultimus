import { useMemo, useState } from 'react'

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'entremet', label: 'Entremets' },
  { value: 'tart', label: 'Tarts' },
]

const normalize = (s) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function RecipeList({ recipes, filters, setFilters, onOpen }) {
  const { type, tags, query } = filters
  const [showAllTags, setShowAllTags] = useState(false)

  const byType = useMemo(
    () => recipes.filter((r) => type === 'all' || r.type === type),
    [recipes, type],
  )

  // Ingredient chips, most common first, with counts for the current type.
  const tagCounts = useMemo(() => {
    const counts = new Map()
    for (const r of byType) for (const t of r.tags) counts.set(t, (counts.get(t) || 0) + 1)
    for (const t of tags) if (!counts.has(t)) counts.set(t, 0)
    return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [byType, tags])

  const results = useMemo(() => {
    const q = normalize(query.trim())
    return byType.filter((r) => {
      if (!tags.every((t) => r.tags.includes(t))) return false
      if (!q) return true
      const hay = normalize(
        r.title + ' ' + r.tags.join(' ') + ' ' + r.components.map((c) => c.name).join(' '),
      )
      return q.split(/\s+/).every((w) => hay.includes(w))
    })
  }, [byType, tags, query])

  const set = (patch) => setFilters({ ...filters, ...patch })
  const toggleTag = (t) =>
    set({ tags: tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t] })
  const hasFilters = type !== 'all' || tags.length > 0 || query

  const TAG_LIMIT = 14
  const visibleTags =
    showAllTags || tagCounts.length <= TAG_LIMIT
      ? tagCounts
      : tagCounts.filter(([t], i) => i < TAG_LIMIT || tags.includes(t))

  return (
    <div className="page">
      <header className="masthead">
        <h1>Entremus Ultimus</h1>
        <p className="sub">
          {recipes.length} entremets &amp; tarts
        </p>
      </header>

      <section className="filters" aria-label="Filters">
        <input
          className="search"
          type="search"
          placeholder="Search recipes or components…"
          value={query}
          onChange={(e) => set({ query: e.target.value })}
        />

        <div className="segmented" role="radiogroup" aria-label="Type">
          {TYPES.map((t) => (
            <button
              key={t.value}
              role="radio"
              aria-checked={type === t.value}
              className={type === t.value ? 'on' : ''}
              onClick={() => set({ type: t.value })}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="chips-label">Main ingredients</div>
        <div className="chips">
          {visibleTags.map(([t, n]) => (
            <button
              key={t}
              className={'chip' + (tags.includes(t) ? ' on' : '')}
              aria-pressed={tags.includes(t)}
              onClick={() => toggleTag(t)}
              disabled={n === 0 && !tags.includes(t)}
            >
              {t} <span className="count">{n}</span>
            </button>
          ))}
          {tagCounts.length > TAG_LIMIT && (
            <button className="chip more" onClick={() => setShowAllTags(!showAllTags)}>
              {showAllTags ? 'Show fewer' : `+${tagCounts.length - TAG_LIMIT} more`}
            </button>
          )}
        </div>

        <div className="result-bar">
          <span>
            {results.length} {results.length === 1 ? 'recipe' : 'recipes'}
          </span>
          {hasFilters && (
            <button className="link" onClick={() => setFilters({ type: 'all', tags: [], query: '' })}>
              Clear filters
            </button>
          )}
        </div>
      </section>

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
              <span className={'badge ' + r.type}>{r.type === 'tart' ? 'Tart' : 'Entremet'}</span>
              <h2>{r.title}</h2>
              <div className="card-tags">
                {r.tags.map((t) => (
                  <span key={t} className={tags.includes(t) ? 'hit' : ''}>
                    {t}
                  </span>
                ))}
              </div>
              <div className="card-meta">
                {r.components.length} components
                {r.servings && <> · {r.servings.split('(')[0].trim()}</>}
              </div>
            </a>
          </li>
        ))}
      </ul>
      {results.length === 0 && (
        <p className="empty">No recipe matches all of these filters.</p>
      )}
    </div>
  )
}
