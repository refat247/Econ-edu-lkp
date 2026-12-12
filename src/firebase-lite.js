// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:44 Asia/Dhaka
// Reason: public pages use Firestore Lite (plain REST, small bundle, no login). One getDoc = one HTTP call = one billed read.
import { initializeApp } from 'firebase/app';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore/lite';
import { firebaseConfig, isLocal } from './config.js';

export const db = getFirestore(initializeApp(firebaseConfig));
if (isLocal) connectFirestoreEmulator(db, '127.0.0.1', 8080);
