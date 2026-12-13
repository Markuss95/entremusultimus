import { useEffect, useMemo, useState } from 'react'
import recipes from './data/recipes.json'
import RecipeList from './RecipeList.jsx'
import RecipeView from './RecipeView.jsx'

// Hash routes: "#/" is the list, "#/r/<id>" is a recipe.
function readRoute() {
  const m = window.location.hash.match(/^#\/r\/([\w-]+)/)
  return m ? m[1] : null
}

export default function App() {
  const [recipeId, setRecipeId] = useState(readRoute)
  const [filters, setFilters] = useState({ type: 'all', tags: [], query: '' })
  const [listScroll, setListScroll] = useState(0)

  useEffect(() => {
    const onHash = () => setRecipeId(readRoute())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const recipe = useMemo(() => recipes.find((r) => r.id === recipeId), [recipeId])

  useEffect(() => {
    document.title = recipe ? `${recipe.title} · Entremus Ultimus` : 'Entremus Ultimus'
    window.scrollTo({ top: recipe ? 0 : listScroll, behavior: 'instant' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe])

  const open = (id) => {
    if (!recipe) setListScroll(window.scrollY)
    window.location.hash = `#/r/${id}`
  }

  const browse = (type) => {
    setFilters({ type, tags: [], query: '' })
    if (recipe) {
      window.location.hash = '#/'
      setTimeout(() => document.getElementById('index')?.scrollIntoView(), 0)
    } else document.getElementById('index')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#/" onClick={() => setListScroll(0)}>
          Entremus <em>Ultimus</em>
        </a>
        <nav>
          <button onClick={() => browse('entremet')}>Entremets</button>
          <button onClick={() => browse('tart')}>Tarts</button>
          <button className="hide-sm" onClick={() => browse('all')}>
            All recipes
          </button>
        </nav>
      </header>

      {recipe ? (
        <RecipeView recipe={recipe} recipes={recipes} onOpen={open} />
      ) : (
        <RecipeList recipes={recipes} filters={filters} setFilters={setFilters} onOpen={open} />
      )}

      <footer className="site-footer">
        <span className="wordmark">
          Entremus <em>Ultimus</em>
        </span>
        <span>A home collection of entremets &amp; tarts</span>
      </footer>
    </>
  )
}
