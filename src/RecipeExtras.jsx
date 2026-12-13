import { useEffect, useMemo, useState } from 'react'
import { useLang } from './i18n.jsx'
import { shoppingList } from './shopping.js'
import { store } from './store.js'

const today = () => new Date().toISOString().slice(0, 10)

function formatDate(iso, lang) {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso)
  return d.toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function ShoppingList({ recipe }) {
  const { t, tr, lang } = useLang()
  const items = useMemo(() => shoppingList(recipe, tr, lang), [recipe, tr, lang])
  const storageKey = 'shop-' + recipe.id
  const [ticked, setTicked] = useState(() => new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')))

  useEffect(() => {
    setTicked(new Set(JSON.parse(localStorage.getItem(storageKey) || '[]')))
  }, [storageKey])

  const toggle = (key) =>
    setTicked((prev) => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      localStorage.setItem(storageKey, JSON.stringify([...next]))
      return next
    })
  const clear = () => {
    localStorage.removeItem(storageKey)
    setTicked(new Set())
  }

  if (!items.length) return null
  return (
    <section className="shopping" id="shopping">
      <div className="shopping-head">
        <h2 className="section-title">{t('shopping')}</h2>
        {ticked.size > 0 && (
          <button className="link" onClick={clear}>
            {t('clearTicks')}
          </button>
        )}
      </div>
      <p className="small">{t('shoppingHint')}</p>
      <ul className="shopping-list">
        {items.map((it) => (
          <li key={it.key} className={ticked.has(it.key) ? 'done' : ''} onClick={() => toggle(it.key)}>
            <span className="qty">{it.amount}</span>
            <span>{it.name}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Journal({ recipe, entry }) {
  const { t, lang } = useLang()
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const data = { made: false, madeOn: null, notes: [], ...entry }

  const save = async (patch) => {
    setBusy(true)
    setError('')
    try {
      const { id: _id, ...rest } = data
      await store.put('journal', recipe.id, { ...rest, ...patch, updatedAt: new Date().toISOString() })
      return true
    } catch {
      setError(t('saveFailed'))
      return false
    } finally {
      setBusy(false)
    }
  }

  const addNote = async () => {
    const text = draft.trim()
    if (!text) return
    const note = { id: Date.now().toString(36), text, date: new Date().toISOString() }
    if (await save({ notes: [note, ...data.notes] })) setDraft('')
  }

  return (
    <section className="journal">
      <div className="journal-head">
        <h2 className="section-title">{t('journalTitle')}</h2>
        <label className="toggle">
          <input
            type="checkbox"
            checked={data.made}
            disabled={busy}
            onChange={(e) => save({ made: e.target.checked, madeOn: e.target.checked ? data.madeOn || today() : null })}
          />
          <span className="track" />
          {t('madeIt')}
        </label>
      </div>
      {data.made && (
        <p className="small made-on">
          {t('madeOn')}{' '}
          <input type="date" value={data.madeOn || ''} max={today()} onChange={(e) => save({ madeOn: e.target.value || null })} />
        </p>
      )}
      <div className="note-form">
        <textarea rows={3} value={draft} placeholder={t('notePlaceholder')} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn-solid" disabled={busy || !draft.trim()} onClick={addNote}>
          {t('addNote')}
        </button>
      </div>
      {error && <p className="form-error">{error}</p>}
      {data.notes.length === 0 ? (
        <p className="small">{t('noNotes')}</p>
      ) : (
        <ul className="note-list">
          {data.notes.map((n) => (
            <li key={n.id}>
              <span className="note-date">{formatDate(n.date, lang)}</span>
              <p>{n.text}</p>
              <button className="link" disabled={busy} onClick={() => save({ notes: data.notes.filter((x) => x.id !== n.id) })}>
                {t('deleteNote')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
