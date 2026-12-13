// Firebase web config. These values are public by design (they identify the
// project, they are not secrets); access is controlled by firestore.rules.
// VITE_FIREBASE_* variables in Netlify override these if set.
const env = import.meta.env

export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'AIzaSyBJDchleqpp3XTQXd37OadVx5DcdfKIhMg',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || 'entremusultimus.firebaseapp.com',
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'entremusultimus',
  appId: env.VITE_FIREBASE_APP_ID || '1:397655417780:web:336137334b04f5dd9588e1',
}

// The accounts allowed to edit. The real check is in firestore.rules.
export const EDITOR_EMAILS = ['marijas19498@gmail.com', 'maarko94@gmail.com']
