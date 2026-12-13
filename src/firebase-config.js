// Firebase web config. These values are public by design (they identify the
// project, they are not secrets); access is controlled by firestore.rules.
// Fill them in here, or set the VITE_FIREBASE_* variables in Netlify.
const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || '',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: env.VITE_FIREBASE_PROJECT_ID || '',
  appId: env.VITE_FIREBASE_APP_ID || '',
}

// The accounts allowed to edit. The real check is in firestore.rules.
export const EDITOR_EMAILS = ['marijas19498@gmail.com', 'maarko94@gmail.com']
