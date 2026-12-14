import { useState } from 'react'
import { useLang } from './i18n.jsx'
import { shrinkImage, slugify, store } from './store.js'

const lines = (s) =>
  s
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

const toForm = (r) => ({
  title: r?.title || '',
  type: r?.type || 'entremet',
  servings: r?.servings || '',
  video: r?.video || '',
  tags: (r?.tags || []).join(', '),
  photo: r?.photo || '',
  photoCut: r?.photoCut || '',
  components: (r?.components?.length ? r.components : [{ name: '' }]).map((c) => ({
    name: c.name || '',
    ingredients: (c.ingredients || []).map((i) => (i.startsWith('§') ? '# ' + i.slice(1) : i)).join('\n'),
    steps: (c.steps || []).join('\n'),
    notes: (c.notes || []).join('\n'),
  })),
})

function PhotoField({ label, value, onChange, t }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="field photo-field">
      <span className="field-label">{label}</span>
      <div className="photo-row">
        {value ? <img src={value} alt="" /> : <span className="photo-empty" />}
        <div>
          <input
            type="file"
            accept="image/*"
            disabled={busy}
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              setBusy(true)
              try {
                onChange(await shrinkImage(f))
              } finally {
                setBusy(false)
                e.target.value = ''
              }
            }}
          />
          {value && (
            <button type="button" className="link" onClick={() => onChange('')}>
              {t('fRemovePhoto')}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default function RecipeEditor({ recipe, recipes, isBase }) {
  const { t } = useLang()
  const [form, setForm] = useState(() => toForm(recipe))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setComp = (i, patch) => set({ components: form.components.map((c, j) => (j === i ? { ...c, ...patch } : c)) })
  const move = (i, d) => {
    const c = [...form.components]
    ;[c[i], c[i + d]] = [c[i + d], c[i]]
    set({ components: c })
  }
  const allTags = [...new Set(recipes.flatMap((r) => r.tags))].sort()

  const save = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    setError('')
    const now = new Date().toISOString()
    let id = recipe?.id
    if (!id) {
      id = slugify(form.title)
      if (recipes.some((r) => r.id === id)) id += '-' + Date.now().toString(36).slice(-4)
    }
    const doc = {
      title: form.title.trim(),
      type: form.type,
      servings: form.servings.trim(),
      video: form.video.trim(),
      tags: form.tags
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => s[0].toUpperCase() + s.slice(1)),
      photo: form.photo || '',
      photoCut: form.photoCut || '',
      components: form.components
        .map((c) => ({
          name: c.name.trim(),
          ingredients: lines(c.ingredients).map((l) => (l.startsWith('#') ? '§' + l.replace(/^#+\s*/, '') : l)),
          steps: lines(c.steps),
          notes: lines(c.notes),
        }))
        .filter((c) => c.name || c.ingredients.length || c.steps.length || c.notes.length),
      createdAt: recipe?.createdAt || now,
      updatedAt: now,
    }
    try {
      await store.put('recipes', id, doc)
      window.location.hash = `#/r/${id}`
    } catch {
      setError(t('saveFailed'))
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!window.confirm(isBase ? t('confirmRestore') : t('confirmDelete'))) return
    setSaving(true)
    try {
      await store.remove('recipes', recipe.id)
      window.location.hash = isBase ? `#/r/${recipe.id}` : '#/'
    } catch {
      setError(t('saveFailed'))
      setSaving(false)
    }
  }

  return (
    <main className="editor">
      <div className="crumbs">
        <a href={recipe ? `#/r/${recipe.id}` : '#/'}>← {recipe ? recipe.title : t('crumbs')}</a>
      </div>
      <h1>{recipe ? t('editTitle') : t('newTitle')}</h1>
      <p className="small">{t('editedNote')}</p>

      <form onSubmit={save}>
        <div className="form-grid">
          <label className="field wide">
            <span className="field-label">{t('fTitle')}</span>
            <input required value={form.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
          <label className="field">
            <span className="field-label">{t('fType')}</span>
            <select value={form.type} onChange={(e) => set({ type: e.target.value })}>
              <option value="entremet">{t('entremet')}</option>
              <option value="tart">{t('tart')}</option>
              <option value="kolac">{t('kolac')}</option>
              <option value="keks">{t('keks')}</option>
            </select>
          </label>
          <label className="field">
            <span className="field-label">{t('fServings')}</span>
            <input value={form.servings} onChange={(e) => set({ servings: e.target.value })} placeholder="10 people" />
          </label>
          <label className="field wide">
            <span className="field-label">{t('fTags')}</span>
            <input list="tag-options" value={form.tags} onChange={(e) => set({ tags: e.target.value })} />
            <datalist id="tag-options">
              {allTags.map((x) => (
                <option key={x} value={x} />
              ))}
            </datalist>
            <span className="field-hint">{t('fTagsHint')}</span>
          </label>
          <label className="field wide">
            <span className="field-label">{t('fVideo')}</span>
            <input type="url" value={form.video} onChange={(e) => set({ video: e.target.value })} placeholder="https://" />
          </label>
          <PhotoField label={t('fPhoto')} value={form.photo} onChange={(v) => set({ photo: v })} t={t} />
          <PhotoField label={t('fPhotoCut')} value={form.photoCut} onChange={(v) => set({ photoCut: v })} t={t} />
        </div>

        <h2 className="section-title">{t('fElements')}</h2>
        {form.components.map((c, i) => (
          <fieldset key={i} className="element-edit">
            <div className="element-edit-head">
              <span className="element-num">{String(i + 1).padStart(2, '0')}</span>
              <input
                className="element-name"
                value={c.name}
                placeholder={t('fElementName')}
                onChange={(e) => setComp(i, { name: e.target.value })}
              />
              <div className="element-tools">
                <button type="button" className="link" disabled={i === 0} onClick={() => move(i, -1)} aria-label={t('fUp')}>
                  ↑
                </button>
                <button type="button" className="link" disabled={i === form.components.length - 1} onClick={() => move(i, 1)} aria-label={t('fDown')}>
                  ↓
                </button>
                <button
                  type="button"
                  className="link danger"
                  onClick={() => set({ components: form.components.filter((_, j) => j !== i) })}
                  aria-label={t('fRemoveElement')}
                >
                  ✕
                </button>
              </div>
            </div>
            <div className="element-edit-body">
              <label className="field">
                <span className="field-label">{t('fIngredients')}</span>
                <textarea rows={7} value={c.ingredients} onChange={(e) => setComp(i, { ingredients: e.target.value })} />
                <span className="field-hint">{t('fIngredientsHint')}</span>
              </label>
              <label className="field">
                <span className="field-label">{t('fSteps')}</span>
                <textarea rows={7} value={c.steps} onChange={(e) => setComp(i, { steps: e.target.value })} />
                <span className="field-hint">{t('fStepsHint')}</span>
              </label>
              <label className="field wide">
                <span className="field-label">{t('fNotes')}</span>
                <textarea rows={2} value={c.notes} onChange={(e) => setComp(i, { notes: e.target.value })} />
              </label>
            </div>
          </fieldset>
        ))}
        <button type="button" className="btn-outline" onClick={() => set({ components: [...form.components, toForm(null).components[0]] })}>
          {t('fAddElement')}
        </button>

        {error && <p className="form-error">{error}</p>}
        <div className="form-actions">
          <button type="submit" className="btn-solid" disabled={saving}>
            {saving ? t('saving') : t('save')}
          </button>
          <a className="btn-outline" href={recipe ? `#/r/${recipe.id}` : '#/'}>
            {t('cancel')}
          </a>
          {recipe && (recipe.custom || recipe.edited) && (
            <button type="button" className="link danger push-right" disabled={saving} onClick={remove}>
              {isBase ? t('restoreRecipe') : t('deleteRecipe')}
            </button>
          )}
        </div>
      </form>
    </main>
  )
}
