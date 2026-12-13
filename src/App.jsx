import { useEffect, useMemo, useState } from 'react'
import baseRecipes from './data/recipes.json'
import RecipeList from './RecipeList.jsx'
import RecipeView from './RecipeView.jsx'
import RecipeEditor from './RecipeEditor.jsx'
import { LangSwitch, useLang } from './i18n.jsx'
import { store, storeEnabled } from './store.js'

const baseIds = new Set(baseRecipes.map((r) => r.id))

// Hash routes: "#/" list, "#/r/<id>" recipe, "#/edit/<id>" editor, "#/new" new recipe.
function readRoute() {
  const h = window.location.hash
  let m = h.match(/^#\/r\/([\w-]+)/)
  if (m) return { page: 'recipe', id: m[1] }
  m = h.match(/^#\/edit\/([\w-]+)/)
  if (m) return { page: 'edit', id: m[1] }
  if (h.startsWith('#/new')) return { page: 'new' }
  return { page: 'list' }
}

export default function App() {
  const [route, setRoute] = useState(readRoute)
  const [filters, setFilters] = useState({ type: 'all', tags: [], query: '', made: 'any' })
  const [listScroll, setListScroll] = useState(0)
  const [user, setUser] = useState(null)
  const [authError, setAuthError] = useState('')
  const [remote, setRemote] = useState([])
  const [journal, setJournal] = useState({})
  const { t, tr } = useLang()
  const canEdit = Boolean(user?.allowed)

  useEffect(() => {
    const onHash = () => setRoute(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => (storeEnabled ? store.onAuth(setUser) : undefined), [])
  useEffect(() => (storeEnabled ? store.onCollection('recipes', setRemote, () => {}) : undefined), [])
  useEffect(() => {
    if (!canEdit) return setJournal({})
    return store.onCollection('journal', (docs) => setJournal(Object.fromEntries(docs.map((d) => [d.id, d]))))
  }, [canEdit])

  // Saved edits replace the built-in recipe with the same id; new recipes come first.
  const recipes = useMemo(() => {
    const byId = new Map(baseRecipes.map((r) => [r.id, r]))
    const added = []
    for (const r of remote) {
      if (baseIds.has(r.id)) byId.set(r.id, { ...r, edited: true })
      else added.push({ ...r, custom: true })
    }
    added.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    return [...added, ...byId.values()]
  }, [remote])

  const recipe = useMemo(
    () => (route.page === 'recipe' || route.page === 'edit' ? recipes.find((r) => r.id === route.id) : undefined),
    [recipes, route],
  )

  const pageKey = route.page + (route.id || '')
  useEffect(() => {
    window.scrollTo({ top: route.page === 'list' ? listScroll : 0, behavior: 'instant' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageKey])

  useEffect(() => {
    document.title = recipe ? `${tr(recipe.title)} · Entremus Ultimus` : 'Entremus Ultimus'
  }, [recipe, tr])

  const open = (id) => {
    if (route.page === 'list') setListScroll(window.scrollY)
    window.location.hash = `#/r/${id}`
  }

  const browse = (type) => {
    setFilters({ type, tags: [], query: '', made: 'any' })
    if (route.page !== 'list') {
      window.location.hash = '#/'
      setTimeout(() => document.getElementById('index')?.scrollIntoView(), 0)
    } else document.getElementById('index')?.scrollIntoView({ behavior: 'smooth' })
  }

  const signIn = async () => {
    setAuthError('')
    try {
      await store.signIn()
    } catch {
      setAuthError(t('signInFailed'))
    }
  }

  let page
  if ((route.page === 'edit' || route.page === 'new') && canEdit && (route.page === 'new' || recipe)) {
    page = <RecipeEditor key={pageKey} recipe={route.page === 'edit' ? recipe : null} recipes={recipes} isBase={recipe ? baseIds.has(recipe.id) : false} />
  } else if (recipe) {
    page = <RecipeView recipe={recipe} recipes={recipes} onOpen={open} canEdit={canEdit} entry={journal[recipe.id]} />
  } else {
    page = (
      <RecipeList recipes={recipes} filters={filters} setFilters={setFilters} onOpen={open} canEdit={canEdit} journal={journal} />
    )
  }

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#/" onClick={() => setListScroll(0)}>
          Entremus <em>Ultimus</em>
        </a>
        <nav>
          <button onClick={() => browse('entremet')}>{t('entremets')}</button>
          <button onClick={() => browse('tart')}>{t('tarts')}</button>
          <button className="hide-sm" onClick={() => browse('all')}>
            {t('allRecipes')}
          </button>
          <LangSwitch />
        </nav>
      </header>

      {page}

      <footer className="site-footer">
        <span className="wordmark">
          Entremus <em>Ultimus</em>
        </span>
        <span>{t('footer')}</span>
        {storeEnabled && (
          <div className="account">
            {user ? (
              <>
                {!user.allowed && <p className="account-warn">{t('notAllowed')}</p>}
                <span>
                  {t('signedInAs')} {user.email}
                </span>
                <button className="link" onClick={() => store.signOut()}>
                  {t('signOut')}
                </button>
              </>
            ) : (
              <button className="link" onClick={signIn}>
                {t('signIn')}
              </button>
            )}
            {authError && <p className="account-warn">{authError}</p>}
          </div>
        )}
      </footer>
    </>
  )
}
