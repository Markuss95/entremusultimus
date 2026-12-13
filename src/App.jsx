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
    if (recipe) window.scrollTo(0, 0)
    else window.scrollTo(0, listScroll)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recipe])

  const open = (id) => {
    setListScroll(window.scrollY)
    window.location.hash = `#/r/${id}`
  }

  if (recipe) return <RecipeView recipe={recipe} />
  return <RecipeList recipes={recipes} filters={filters} setFilters={setFilters} onOpen={open} />
}
