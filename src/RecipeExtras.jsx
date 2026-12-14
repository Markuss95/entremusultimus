import { useEffect, useMemo, useState } from 'react'
import { useLang } from './i18n.jsx'
import { shoppingList } from './shopping.js'
import { shrinkImage, store } from './store.js'
import { scaleIngredient } from './scale.js'

const today = () => new Date().toISOString().slice(0, 10)

function formatDate(iso, lang) {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso)
  return d.toLocaleDateString(lang === 'hr' ? 'hr-HR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

export function ShoppingList({ recipe, scale = 1 }) {
  const { t, tr, lang } = useLang()
  const items = useMemo(
    () => shoppingList(recipe, (s) => scaleIngredient(tr(s), scale, lang), lang),
    [recipe, tr, lang, scale],
  )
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

export function useBakes(recipeId, enabled) {
  const [bakes, setBakes] = useState([])
  useEffect(() => {
    if (!enabled) return setBakes([])
    return store.onWhere('bakes', 'recipeId', recipeId, (docs) =>
      setBakes(docs.sort((a, b) => (b.date || '').localeCompare(a.date || ''))),
    )
  }, [recipeId, enabled])
  return bakes
}

function Bakes({ recipe, bakes }) {
  const { t, lang } = useLang()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [open, setOpen] = useState(null)

  const add = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true)
    setError('')
    try {
      let image
      try {
        image = await shrinkImage(file, 1200, 0.8)
        // Firestore documents are limited to 1 MiB, so shrink further if needed.
        if (image.length > 900000) image = await shrinkImage(file, 900, 0.7)
        if (image.length > 900000) image = await shrinkImage(file, 700, 0.6)
      } catch {
        setError(t('photoUnreadable'))
        return
      }
      const id = recipe.id + '-' + Date.now().toString(36)
      await store.put('bakes', id, { recipeId: recipe.id, image, date: new Date().toISOString() })
    } catch (err) {
      console.error('Bake photo save failed', err)
      setError(err?.code === 'permission-denied' ? t('bakesDenied') : t('saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  const remove = async (b) => {
    if (!window.confirm(t('confirmDeletePhoto'))) return
    setOpen(null)
    try {
      await store.remove('bakes', b.id)
    } catch {
      setError(t('saveFailed'))
    }
  }

  return (
    <div className="bakes">
      <h3 className="mini-title">{t('bakes')}</h3>
      <div className="bake-grid">
        {bakes.map((b) => (
          <button key={b.id} className="bake" onClick={() => setOpen(b)}>
            <img src={b.image} alt={formatDate(b.date, lang)} loading="lazy" />
            <span>{formatDate(b.date, lang)}</span>
          </button>
        ))}
        <label className={'bake add' + (busy ? ' busy' : '')}>
          <input type="file" accept="image/*" disabled={busy} onChange={add} />
          <span>{busy ? t('addingBake') : t('addBake')}</span>
        </label>
      </div>
      {error && <p className="form-error">{error}</p>}
      {open && (
        <div className="lightbox" role="dialog" onClick={() => setOpen(null)}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={open.image} alt="" />
            <figcaption>
              <span>{formatDate(open.date, lang)}</span>
              <button className="link danger" onClick={() => remove(open)}>
                {t('deletePhoto')}
              </button>
              <button className="link" onClick={() => setOpen(null)}>
                {t('close')}
              </button>
            </figcaption>
          </figure>
        </div>
      )}
    </div>
  )
}

export function Journal({ recipe, entry, bakes = [] }) {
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
      <Bakes recipe={recipe} bakes={bakes} />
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
