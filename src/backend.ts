import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import {
  connectFirestoreEmulator,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from 'firebase/firestore'
import { firebaseConfig } from './firebase-config'

const useEmulator = import.meta.env.VITE_USE_EMULATOR === '1'
const config: FirebaseOptions | null = useEmulator
  ? { projectId: 'demo-contacts', apiKey: 'demo' }
  : firebaseConfig

export let backend: { auth: Auth; db: Firestore } | null = null

if (config) {
  const app = initializeApp(config)
  const auth = getAuth(app)
  // Keeps a copy on the device, so the app opens and saves without a signal.
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  })
  if (useEmulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8085)
  }
  backend = { auth, db }
}
