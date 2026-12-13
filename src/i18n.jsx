import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

// Croatian plural forms: 1 recept, 2–4 recepta, 5+ recepata (11–14 take the last form).
const hrPlural = (n, one, few, many) => {
  const d = n % 10
  const h = n % 100
  if (d === 1 && h !== 11) return one
  if (d >= 2 && d <= 4 && (h < 12 || h > 14)) return few
  return many
}

const UI = {
  en: {
    entremets: 'Entremets',
    tarts: 'Tarts',
    allRecipes: 'All recipes',
    entremet: 'Entremet',
    tart: 'Tart',
    entremetCakes: 'Entremet cakes',
    footer: 'A home collection of entremets & tarts',
    eyebrow: 'The recipe collection',
    heroA: 'Entremets & tarts,',
    heroB: 'layer by layer',
    lede: (n) => `${n} recipes for glazed entremets, petit gâteaux and tarts, with every element written out step by step.`,
    recipes: (n) => `${n} ${n === 1 ? 'recipe' : 'recipes'}`,
    elements: (n) => `${n} ${n === 1 ? 'element' : 'elements'}`,
    browseFlavour: 'Browse by flavour',
    index: 'Recipe index',
    search: 'Search recipes or elements…',
    filter: 'Filter',
    type: 'Type',
    flavour: 'Flavour',
    reset: 'Reset filters',
    none: 'No recipe matches all of these filters.',
    filterRecipes: 'Filter recipes',
    done: 'Done',
    show: (n) => `Show ${n} ${n === 1 ? 'recipe' : 'recipes'}`,
    crumbs: 'Recipes',
    whole: 'Whole cake',
    cut: 'Cross-section',
    illustration: 'Cross-section illustration',
    serves: 'Serves',
    elementsLabel: 'Elements',
    video: 'Watch the video ↗',
    awake: 'Keep screen on',
    hint: 'Tap an ingredient or step to tick it off as you go.',
    before: 'Before you start',
    ingredients: 'Ingredients',
    method: 'Method',
    related: 'You might also like',
    language: 'Language',
  },
  hr: {
    entremets: 'Entremeti',
    tarts: 'Tartovi',
    allRecipes: 'Svi recepti',
    entremet: 'Entremet',
    tart: 'Tart',
    entremetCakes: 'Entremet torte',
    footer: 'Kućna zbirka entremeta i tartova',
    eyebrow: 'Zbirka recepata',
    heroA: 'Entremeti i tartovi,',
    heroB: 'sloj po sloj',
    lede: (n) =>
      `${n} ${hrPlural(n, 'recept', 'recepta', 'recepata')} za glazirane entremete, petit gâteaux i tartove, sa svakim elementom opisanim korak po korak.`,
    recipes: (n) => `${n} ${hrPlural(n, 'recept', 'recepta', 'recepata')}`,
    elements: (n) => `${n} ${hrPlural(n, 'element', 'elementa', 'elemenata')}`,
    browseFlavour: 'Pretraži po okusu',
    index: 'Kazalo recepata',
    search: 'Pretraži recepte ili elemente…',
    filter: 'Filtri',
    type: 'Vrsta',
    flavour: 'Okus',
    reset: 'Poništi filtre',
    none: 'Nijedan recept ne odgovara svim odabranim filtrima.',
    filterRecipes: 'Filtriraj recepte',
    done: 'Gotovo',
    show: (n) => `Prikaži ${n} ${hrPlural(n, 'recept', 'recepta', 'recepata')}`,
    crumbs: 'Recepti',
    whole: 'Cijela torta',
    cut: 'Presjek',
    illustration: 'Ilustracija presjeka',
    serves: 'Porcije',
    elementsLabel: 'Elementi',
    video: 'Pogledaj video ↗',
    awake: 'Zaslon uvijek upaljen',
    hint: 'Dodirnite sastojak ili korak da ga označite dok radite.',
    before: 'Prije početka',
    ingredients: 'Sastojci',
    method: 'Postupak',
    related: 'Moglo bi vam se svidjeti',
    language: 'Jezik',
  },
}

const LangContext = createContext(null)
const KEY = 'entremus-lang'

function initialLang() {
  try {
    return localStorage.getItem(KEY) === 'hr' ? 'hr' : 'en'
  } catch {
    return 'en'
  }
}

export function LangProvider({ children }) {
  const [lang, setLangState] = useState(initialLang)
  const [dict, setDict] = useState(null)

  // The Croatian recipe text is large, so it is only fetched once Croatian is picked.
  useEffect(() => {
    document.documentElement.lang = lang
    if (lang === 'hr' && !dict) import('./data/recipes.hr.json').then((m) => setDict(m.default))
  }, [lang, dict])

  const setLang = useCallback((l) => {
    setLangState(l)
    try {
      localStorage.setItem(KEY, l)
    } catch {
      /* private mode */
    }
  }, [])

  // Recipe text: English is the source, Croatian comes from the dictionary.
  const tr = useCallback(
    (s) => {
      if (lang !== 'hr' || !dict || !s) return s
      if (s.startsWith('§')) return '§' + (dict[s.slice(1).trim()] ?? s.slice(1))
      return dict[s] ?? dict[s.trim()] ?? s
    },
    [lang, dict],
  )

  // Interface text.
  const t = useCallback(
    (key, n) => {
      const v = UI[lang][key] ?? UI.en[key]
      return typeof v === 'function' ? v(n) : v
    },
    [lang],
  )

  const value = useMemo(() => ({ lang, setLang, t, tr }), [lang, setLang, t, tr])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}

export const useLang = () => useContext(LangContext)

export function LangSwitch() {
  const { lang, setLang, t } = useLang()
  return (
    <div className="lang-switch" role="group" aria-label={t('language')}>
      {['en', 'hr'].map((l) => (
        <button key={l} className={lang === l ? 'on' : ''} aria-pressed={lang === l} onClick={() => setLang(l)}>
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
