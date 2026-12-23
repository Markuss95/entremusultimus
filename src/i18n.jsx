import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import enDict from './data/recipes.en.json'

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
    kolaci: 'Cakes',
    keksi: 'Cookies',
    allRecipes: 'All recipes',
    entremet: 'Entremet',
    tart: 'Tart',
    kolac: 'Cake',
    keks: 'Cookie',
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
    emptyType: 'No recipes here yet.',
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
    shopping: 'Shopping list',
    scaleLabel: 'Scale the recipe',
    byIngredient: 'By an ingredient you have',
    chooseIngredient: 'Choose an ingredient',
    iHave: 'I have',
    byPan: 'By pan size and shape (same height)',
    panFrom: 'Recipe is for',
    panTo: 'I am using',
    round: 'Round',
    rect: 'Rectangle',
    diameter: 'Diameter in cm',
    width: 'Width in cm',
    length: 'Length in cm',
    diameterShort: 'Diameter',
    widthShort: 'Width',
    lengthShort: 'Length',
    scaledNote: (n) => `Amounts ×${n}. Times, temperatures and sizes in the method stay as written.`,
    original: 'Back to original',
    shoppingHint: 'Everything for the whole recipe, with matching ingredients added up. Tick things off as you shop.',
    clearTicks: 'Clear ticks',
    signIn: 'Sign in',
    signOut: 'Sign out',
    signInShort: 'Sign in',
    signedInAs: 'Signed in as',
    notAllowed: 'You can save favourite lists. Only Marija and Marko can edit recipes.',
    signInFailed: 'Sign-in did not work. Please try again.',
    newRecipe: '+ New recipe',
    edit: 'Edit recipe',
    made: 'Made',
    madeIt: "I've made this",
    madeOn: 'Made on',
    journalTitle: 'My notes',
    notePlaceholder: 'How did it go? Changes for next time…',
    addNote: 'Add note',
    bakes: 'My bakes',
    addBake: '+ Add a photo of my bake',
    addingBake: 'Uploading…',
    myBake: 'My bake',
    deletePhoto: 'Delete photo',
    confirmDeletePhoto: 'Delete this photo?',
    close: 'Close',
    noNotes: 'No notes yet.',
    deleteNote: 'Delete',
    journal: 'My kitchen',
    anyRecipe: 'All',
    madeOnes: 'Made',
    notYet: 'Not made yet',
    editTitle: 'Edit recipe',
    newTitle: 'New recipe',
    fTitle: 'Title',
    fType: 'Type',
    fServings: 'Serves',
    fVideo: 'Video link',
    fTags: 'Main ingredients',
    fTagsHint: 'Separated by commas, e.g. Chocolate, Raspberry',
    fPhoto: 'Photo',
    fPhotoCut: 'Cross-section photo',
    fRemovePhoto: 'Remove',
    fElements: 'Elements',
    fElementName: 'Element name',
    fIngredients: 'Ingredients',
    fIngredientsHint: 'One per line. Start a line with # for a subheading.',
    fSteps: 'Method',
    fStepsHint: 'One step per line.',
    fNotes: 'Notes',
    fAddElement: '+ Add element',
    fRemoveElement: 'Remove element',
    fUp: 'Move up',
    fDown: 'Move down',
    save: 'Save recipe',
    saving: 'Saving…',
    cancel: 'Cancel',
    saveFailed: 'Could not save. Check your connection and try again.',
    photoUnreadable: 'This photo could not be read. Try a JPG or PNG.',
    bakesDenied: 'The database refused the photo. The latest Firestore rules (with bake photos) need to be published in the Firebase console.',
    deleteRecipe: 'Delete recipe',
    restoreRecipe: 'Restore original',
    confirmDelete: 'Delete this recipe for good?',
    confirmRestore: 'Undo all your edits and go back to the original recipe?',
    editedNote: 'Edited text shows as you wrote it in both languages.',
    myLists: 'My lists',
    lists: 'Lists',
    save: 'Save',
    saved: 'Saved',
    saveTo: 'Save to',
    defaultList: 'Favourites',
    newListName: 'New list name…',
    add: 'Add',
    createList: 'Create list',
    listName: 'List name',
    rename: 'Rename',
    saveName: 'Save',
    deleteList: 'Delete list',
    confirmDeleteList: (n) => `Delete the list "${n}"? The recipes stay in the collection.`,
    removeFromList: 'Remove from list',
    emptyList: 'No recipes in this list yet. Open a recipe and tap Save to add it.',
    noLists: 'You have no lists yet. Create one above, or tap Save on any recipe.',
    browseRecipes: 'Browse recipes',
    listsPrivate: 'Only you can see your lists.',
    listsSignIn: 'Sign in with Google to keep your own lists of favourite recipes.',
    listFailed: 'Could not save the list. Check your connection and try again.',
    listsDenied: 'The database refused the list. The latest Firestore rules (with favourite lists) need to be published in the Firebase console.',
  },
  hr: {
    entremets: 'Entremeti',
    tarts: 'Tartovi',
    kolaci: 'Kolači',
    keksi: 'Keksi',
    allRecipes: 'Svi recepti',
    entremet: 'Entremet',
    tart: 'Tart',
    kolac: 'Kolač',
    keks: 'Keks',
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
    emptyType: 'Ovdje još nema recepata.',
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
    shopping: 'Popis za kupnju',
    scaleLabel: 'Preračunaj recept',
    byIngredient: 'Prema sastojku koji imate',
    chooseIngredient: 'Odaberite sastojak',
    iHave: 'Imam',
    byPan: 'Prema veličini i obliku kalupa (ista visina)',
    panFrom: 'Recept je za',
    panTo: 'Ja koristim',
    round: 'Okrugli',
    rect: 'Pravokutni',
    diameter: 'Promjer u cm',
    width: 'Širina u cm',
    length: 'Duljina u cm',
    diameterShort: 'Promjer',
    widthShort: 'Širina',
    lengthShort: 'Duljina',
    scaledNote: (n) => `Količine ×${n}. Vremena, temperature i veličine u postupku ostaju kao u izvorniku.`,
    original: 'Vrati izvorne količine',
    shoppingHint: 'Sve za cijeli recept, s istim sastojcima zbrojenima. Označavajte stvari dok kupujete.',
    clearTicks: 'Očisti oznake',
    signIn: 'Prijava',
    signOut: 'Odjava',
    signInShort: 'Prijava',
    signedInAs: 'Prijavljeni ste kao',
    notAllowed: 'Možete spremati popise omiljenih. Recepte uređuju samo Marija i Marko.',
    signInFailed: 'Prijava nije uspjela. Pokušajte ponovno.',
    newRecipe: '+ Novi recept',
    edit: 'Uredi recept',
    made: 'Napravljeno',
    madeIt: 'Napravila sam ovo',
    madeOn: 'Napravljeno',
    journalTitle: 'Moje bilješke',
    notePlaceholder: 'Kako je prošlo? Što promijeniti idući put…',
    addNote: 'Dodaj bilješku',
    bakes: 'Moji kolači',
    addBake: '+ Dodaj fotografiju svog kolača',
    addingBake: 'Učitavanje…',
    myBake: 'Moja izvedba',
    deletePhoto: 'Obriši fotografiju',
    confirmDeletePhoto: 'Obrisati ovu fotografiju?',
    close: 'Zatvori',
    noNotes: 'Još nema bilješki.',
    deleteNote: 'Obriši',
    journal: 'Moja kuhinja',
    anyRecipe: 'Sve',
    madeOnes: 'Napravljeno',
    notYet: 'Još nije napravljeno',
    editTitle: 'Uredi recept',
    newTitle: 'Novi recept',
    fTitle: 'Naziv',
    fType: 'Vrsta',
    fServings: 'Porcije',
    fVideo: 'Poveznica na video',
    fTags: 'Glavni sastojci',
    fTagsHint: 'Odvojeni zarezom, npr. Chocolate, Raspberry',
    fPhoto: 'Fotografija',
    fPhotoCut: 'Fotografija presjeka',
    fRemovePhoto: 'Ukloni',
    fElements: 'Elementi',
    fElementName: 'Naziv elementa',
    fIngredients: 'Sastojci',
    fIngredientsHint: 'Jedan po retku. Redak koji počinje s # je podnaslov.',
    fSteps: 'Postupak',
    fStepsHint: 'Jedan korak po retku.',
    fNotes: 'Napomene',
    fAddElement: '+ Dodaj element',
    fRemoveElement: 'Ukloni element',
    fUp: 'Gore',
    fDown: 'Dolje',
    save: 'Spremi recept',
    saving: 'Spremanje…',
    cancel: 'Odustani',
    saveFailed: 'Spremanje nije uspjelo. Provjerite vezu i pokušajte ponovno.',
    photoUnreadable: 'Ovu fotografiju nije moguće učitati. Pokušajte s JPG ili PNG.',
    bakesDenied: 'Baza je odbila fotografiju. U Firebase konzoli treba objaviti najnovija Firestore pravila (s fotografijama pečenja).',
    deleteRecipe: 'Obriši recept',
    restoreRecipe: 'Vrati izvorni',
    confirmDelete: 'Trajno obrisati ovaj recept?',
    confirmRestore: 'Poništiti sve izmjene i vratiti izvorni recept?',
    editedNote: 'Izmijenjeni tekst prikazuje se onako kako ste ga napisali, na oba jezika.',
    myLists: 'Moji popisi',
    lists: 'Popisi',
    save: 'Spremi',
    saved: 'Spremljeno',
    saveTo: 'Spremi u',
    defaultList: 'Omiljeni',
    newListName: 'Naziv novog popisa…',
    add: 'Dodaj',
    createList: 'Novi popis',
    listName: 'Naziv popisa',
    rename: 'Preimenuj',
    saveName: 'Spremi',
    deleteList: 'Obriši popis',
    confirmDeleteList: (n) => `Obrisati popis „${n}”? Recepti ostaju u zbirci.`,
    removeFromList: 'Makni s popisa',
    emptyList: 'Na ovom popisu još nema recepata. Otvorite recept i dodirnite Spremi.',
    noLists: 'Još nemate popisa. Napravite jedan gore ili dodirnite Spremi na bilo kojem receptu.',
    browseRecipes: 'Pregledaj recepte',
    listsPrivate: 'Vaše popise vidite samo vi.',
    listsSignIn: 'Prijavite se Google računom kako biste vodili vlastite popise omiljenih recepata.',
    listFailed: 'Popis nije spremljen. Provjerite vezu i pokušajte ponovno.',
    listsDenied: 'Baza je odbila popis. U Firebase konzoli treba objaviti najnovija Firestore pravila (s popisima omiljenih).',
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

  // Recipe text: mostly written in English, with Croatian from the dictionary.
  // Recipes added in the app in Croatian get their English from recipes.en.json.
  const tr = useCallback(
    (s) => {
      const d = lang === 'hr' ? dict : enDict
      if (!d || !s) return s
      if (s.startsWith('§')) return '§' + (d[s.slice(1).trim()] ?? s.slice(1))
      return d[s] ?? d[s.trim()] ?? s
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

// Flavours typed in Croatian join the English one, so each has a single filter.
export const englishTags = (tags) => [...new Set((tags || []).map((x) => enDict[x] ?? x))]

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
