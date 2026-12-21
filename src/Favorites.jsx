// Favourite lists: every signed-in Google account keeps its own named lists of
// recipes in users/<uid>/lists/<listId> = { name, recipeIds, createdAt, updatedAt }.
import { useEffect, useMemo, useRef, useState } from 'react'
import { CardArt } from './CakeArt.jsx'
import { useLang } from './i18n.jsx'
import { store, slugify } from './store.js'

const path = (uid) => `users/${uid}/lists`
const now = () => new Date().toISOString()
const newId = (name) => `${slugify(name).slice(0, 30)}-${Date.now().toString(36)}`

export function useLists(user) {
  const [lists, setLists] = useState([])
  const [error, setError] = useState('')
  const uid = user?.uid
  useEffect(() => {
    setLists([])
    setError('')
    if (!uid) return
    return store.onCollection(
      path(uid),
      (docs) => setLists(docs.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''))),
      (e) => setError(e?.code || 'error'),
    )
  }, [uid])
  return { lists, error }
}

export const listActions = (uid) => ({
  async create(name, recipeIds = []) {
    const id = newId(name)
    await store.put(path(uid), id, { name: name.trim(), recipeIds, createdAt: now(), updatedAt: now() })
    return id
  },
  save(list, patch) {
    const { id, ...rest } = list
    return store.put(path(uid), id, { ...rest, ...patch, updatedAt: now() })
  },
  remove(list) {
    return store.remove(path(uid), list.id)
  },
})

function Heart({ filled }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={'heart' + (filled ? ' filled' : '')}>
      <path d="M12 20.3s-7.6-4.6-9.2-9.4C1.7 7.6 3.9 4.4 7.2 4.4c2 0 3.6 1.1 4.8 2.8 1.2-1.7 2.8-2.8 4.8-2.8 3.3 0 5.5 3.2 4.4 6.5-1.6 4.8-9.2 9.4-9.2 9.4z" />
    </svg>
  )
}

export function HeartBadge() {
  return (
    <span className="fav-badge">
      <Heart filled />
    </span>
  )
}

// "Save" button on a recipe: tick the lists it belongs to, or start a new one.
export function SaveToList({ recipe, user, lists, onSignIn }) {
  const { t } = useLang()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [err, setErr] = useState('')
  const wrap = useRef(null)
  const saved = lists.some((l) => l.recipeIds?.includes(recipe.id))
  const act = user ? listActions(user.uid) : null

  useEffect(() => {
    if (!open) return
    const close = (e) => wrap.current && !wrap.current.contains(e.target) && setOpen(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [open])

  const fail = (e) => setErr(t(e?.code === 'permission-denied' ? 'listsDenied' : 'listFailed'))
  const click = async () => {
    setErr('')
    if (!user) return onSignIn()
    // First time: make a "Favourites" list with this recipe in it right away.
    if (!lists.length) {
      setOpen(true)
      try {
        await act.create(t('defaultList'), [recipe.id])
      } catch (e) {
        fail(e)
      }
      return
    }
    setOpen((o) => !o)
  }
  const toggle = (l) => {
    const ids = l.recipeIds || []
    act.save(l, { recipeIds: ids.includes(recipe.id) ? ids.filter((x) => x !== recipe.id) : [...ids, recipe.id] }).catch(fail)
  }
  const add = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    try {
      await act.create(name, [recipe.id])
      setName('')
    } catch (e) {
      fail(e)
    }
  }

  return (
    <div className="fav-wrap" ref={wrap}>
      <button className={'btn-outline fav-btn' + (saved ? ' on' : '')} onClick={click} aria-expanded={open}>
        <Heart filled={saved} /> {saved ? t('saved') : t('save')}
      </button>
      {open && user && (
        <div className="fav-menu">
          <span className="small">{t('saveTo')}</span>
          {lists.map((l) => (
            <label key={l.id} className="check">
              <input type="checkbox" checked={Boolean(l.recipeIds?.includes(recipe.id))} onChange={() => toggle(l)} />
              <span>{l.name}</span>
              <em>{l.recipeIds?.length || 0}</em>
            </label>
          ))}
          <form className="fav-new" onSubmit={add}>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('newListName')} maxLength={60} />
            <button className="link" disabled={!name.trim()}>
              {t('add')}
            </button>
          </form>
          {err && <p className="form-error">{err}</p>}
          <a className="link" href="#/lists">
            {t('myLists')} →
          </a>
        </div>
      )}
      {!open && err && <p className="form-error">{err}</p>}
    </div>
  )
}

// The "My lists" page: pick a list, rename it, delete it, take recipes out.
export function ListsPage({ user, lists, listsError, recipes, listId, onOpen, onSignIn }) {
  const { t, tr } = useLang()
  const [name, setName] = useState('')
  const [renaming, setRenaming] = useState(null)
  const [err, setErr] = useState('')
  const act = user ? listActions(user.uid) : null
  const current = lists.find((l) => l.id === listId) || lists[0]
  const byId = useMemo(() => new Map(recipes.map((r) => [r.id, r])), [recipes])
  const items = (current?.recipeIds || []).map((id) => byId.get(id)).filter(Boolean)
  const fail = (e) => setErr(t(e?.code === 'permission-denied' ? 'listsDenied' : 'listFailed'))

  useEffect(() => setRenaming(null), [current?.id])

  if (!user)
    return (
      <main className="lists-page">
        <h1>{t('myLists')}</h1>
        <p className="lede">{t('listsSignIn')}</p>
        <button className="btn-solid small-btn" onClick={onSignIn}>
          {t('signInShort')}
        </button>
      </main>
    )

  const create = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setErr('')
    try {
      const id = await act.create(name)
      setName('')
      window.location.hash = `#/lists/${id}`
    } catch (e) {
      fail(e)
    }
  }
  const rename = async (e) => {
    e.preventDefault()
    if (!renaming?.trim()) return
    setErr('')
    try {
      await act.save(current, { name: renaming.trim() })
      setRenaming(null)
    } catch (e) {
      fail(e)
    }
  }
  const del = async () => {
    if (!window.confirm(t('confirmDeleteList', current.name))) return
    setErr('')
    try {
      await act.remove(current)
      window.location.hash = '#/lists'
    } catch (e) {
      fail(e)
    }
  }
  const take = (id) => act.save(current, { recipeIds: current.recipeIds.filter((x) => x !== id) }).catch(fail)

  return (
    <main className="lists-page">
      <div className="crumbs">
        <a href="#/">{t('crumbs')}</a> <span>/</span> {t('myLists')}
      </div>
      <h1>{t('myLists')}</h1>
      <p className="small">{t('listsPrivate')}</p>

      <div className="list-tabs">
        {lists.map((l) => (
          <a key={l.id} className={'chip' + (current?.id === l.id ? ' on' : '')} href={`#/lists/${l.id}`}>
            {l.name} <em>{l.recipeIds?.length || 0}</em>
          </a>
        ))}
        <form className="fav-new inline" onSubmit={create}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('newListName')} maxLength={60} />
          <button className="btn-solid small-btn" disabled={!name.trim()}>
            {t('createList')}
          </button>
        </form>
      </div>
      {(err || listsError) && <p className="form-error">{err || t(listsError === 'permission-denied' ? 'listsDenied' : 'listFailed')}</p>}

      {!current ? (
        <div className="empty">
          <p>{t('noLists')}</p>
        </div>
      ) : (
        <section className="list-body">
          <div className="list-head">
            {renaming !== null ? (
              <form className="fav-new inline" onSubmit={rename}>
                <input autoFocus value={renaming} onChange={(e) => setRenaming(e.target.value)} maxLength={60} aria-label={t('listName')} />
                <button className="btn-solid small-btn" disabled={!renaming.trim()}>
                  {t('saveName')}
                </button>
                <button type="button" className="link" onClick={() => setRenaming(null)}>
                  {t('cancel')}
                </button>
              </form>
            ) : (
              <>
                <h2 className="section-title">{current.name}</h2>
                <button className="link" onClick={() => setRenaming(current.name)}>
                  {t('rename')}
                </button>
                <button className="link danger" onClick={del}>
                  {t('deleteList')}
                </button>
              </>
            )}
          </div>
          {items.length === 0 ? (
            <div className="empty">
              <p>{t('emptyList')}</p>
              <a className="btn-outline" href="#/">
                {t('browseRecipes')}
              </a>
            </div>
          ) : (
            <ul className="grid">
              {items.map((r) => (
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
                  <button className="link remove-from-list" onClick={() => take(r.id)}>
                    {t('removeFromList')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  )
}

export function HeaderListsLink({ t }) {
  return (
    <a className="lists-link" href="#/lists" aria-label={t('lists')} title={t('myLists')}>
      <Heart />
      <span className="hide-sm">{t('lists')}</span>
    </a>
  )
}
