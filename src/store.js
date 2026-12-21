// Saved data: recipe edits, new recipes, Marija's journal (made + notes) and
// every signed-in user's own favourite lists (users/<uid>/lists).
// Uses Firebase when it is configured. A local mock (VITE_MOCK_STORE=1) lets the
// editing screens be tried without a Firebase project.
import { firebaseConfig, EDITOR_EMAILS } from './firebase-config.js'

const mock = import.meta.env.VITE_MOCK_STORE === '1'
export const storeEnabled = mock || Boolean(firebaseConfig.apiKey && firebaseConfig.projectId)

const isEditor = (email) => EDITOR_EMAILS.includes((email || '').toLowerCase())

/* ---------- Firebase ---------- */

let fb
async function firebase() {
  if (fb) return fb
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import('firebase/app'),
    import('firebase/auth'),
    import('firebase/firestore'),
  ])
  const app = initializeApp(firebaseConfig)
  fb = { auth, fs, a: auth.getAuth(app), db: fs.getFirestore(app) }
  return fb
}

const firebaseStore = {
  onAuth(cb) {
    let unsub = () => {}
    let stopped = false
    firebase().then(({ auth, a }) => {
      if (stopped) return
      auth.getRedirectResult(a).catch(() => {})
      unsub = auth.onAuthStateChanged(a, (u) =>
        cb(u ? { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL, allowed: isEditor(u.email) && u.emailVerified } : null),
      )
    })
    return () => {
      stopped = true
      unsub()
    }
  },
  async signIn() {
    const { auth, a } = await firebase()
    const provider = new auth.GoogleAuthProvider()
    provider.setCustomParameters({ prompt: 'select_account' })
    try {
      await auth.signInWithPopup(a, provider)
    } catch (e) {
      if (e?.code === 'auth/popup-blocked' || e?.code === 'auth/operation-not-supported-in-this-environment')
        await auth.signInWithRedirect(a, provider)
      else if (e?.code !== 'auth/popup-closed-by-user' && e?.code !== 'auth/cancelled-popup-request') throw e
    }
  },
  async signOut() {
    const { auth, a } = await firebase()
    await auth.signOut(a)
  },
  onCollection(name, cb, onError) {
    let unsub = () => {}
    let stopped = false
    firebase().then(({ fs, db }) => {
      if (stopped) return
      unsub = fs.onSnapshot(
        fs.collection(db, name),
        (snap) => cb(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
        (err) => onError?.(err),
      )
    })
    return () => {
      stopped = true
      unsub()
    }
  },
  onWhere(name, field, value, cb, onError) {
    let unsub = () => {}
    let stopped = false
    firebase().then(({ fs, db }) => {
      if (stopped) return
      unsub = fs.onSnapshot(
        fs.query(fs.collection(db, name), fs.where(field, '==', value)),
        (snap) => cb(snap.docs.map((d) => ({ ...d.data(), id: d.id }))),
        (err) => onError?.(err),
      )
    })
    return () => {
      stopped = true
      unsub()
    }
  },
  async put(name, id, data) {
    const { fs, db } = await firebase()
    await fs.setDoc(fs.doc(db, name, id), data)
  },
  async remove(name, id) {
    const { fs, db } = await firebase()
    await fs.deleteDoc(fs.doc(db, name, id))
  },
}

/* ---------- local mock ---------- */

const listeners = new Set()
const read = (name) => JSON.parse(localStorage.getItem('mock-' + name) || '{}')
const write = (name, v) => {
  localStorage.setItem('mock-' + name, JSON.stringify(v))
  listeners.forEach((l) => l())
}
const mockStore = {
  onAuth(cb) {
    const fire = () => {
      const email = localStorage.getItem('mock-user')
      cb(email ? { uid: email, email, name: email.split('@')[0], photo: null, allowed: isEditor(email) } : null)
    }
    listeners.add(fire)
    fire()
    return () => listeners.delete(fire)
  },
  async signIn() {
    localStorage.setItem('mock-user', localStorage.getItem('mock-signin-as') || EDITOR_EMAILS[0])
    listeners.forEach((l) => l())
  },
  async signOut() {
    localStorage.removeItem('mock-user')
    listeners.forEach((l) => l())
  },
  onCollection(name, cb) {
    const fire = () => cb(Object.entries(read(name)).map(([id, v]) => ({ ...v, id })))
    listeners.add(fire)
    fire()
    return () => listeners.delete(fire)
  },
  onWhere(name, field, value, cb) {
    return mockStore.onCollection(name, (docs) => cb(docs.filter((d) => d[field] === value)))
  },
  async put(name, id, data) {
    write(name, { ...read(name), [id]: data })
  },
  async remove(name, id) {
    const all = read(name)
    delete all[id]
    write(name, all)
  },
}

export const store = mock ? mockStore : firebaseStore

/* ---------- helpers ---------- */

export const slugify = (s) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'recipe'

// Shrinks a photo so it fits comfortably inside one Firestore document.
export function shrinkImage(file, max = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * scale)
      c.height = Math.round(img.height * scale)
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
      let url = c.toDataURL('image/webp', quality)
      if (!url.startsWith('data:image/webp')) url = c.toDataURL('image/jpeg', quality)
      URL.revokeObjectURL(img.src)
      resolve(url)
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })
}
