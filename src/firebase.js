// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock)
// Reason: P2 Firebase init. Uses the local emulators on localhost; the real config is added only in P7 (owner approval).
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';

const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);

// P7 will replace this with the teacher's real Firebase web config (it is public by design).
const config = {
  apiKey: 'demo-api-key',
  authDomain: 'demo-econ-lkp.firebaseapp.com',
  projectId: 'demo-econ-lkp',
};

export const app = initializeApp(config);
export const auth = getAuth(app);
export const db = getFirestore(app);

if (isLocal) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
