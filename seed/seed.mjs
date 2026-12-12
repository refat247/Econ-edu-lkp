// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock)
// Reason: load the SYNTHETIC seed into the LOCAL emulator only (project demo-econ-lkp).
// Refuses to run unless both emulator hosts are set, so it can never touch a real project.
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { buildSeed, seedDocs } from './data.mjs';

if (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error('Refusing: run through `npm run seed` (emulator only).');
  process.exit(1);
}
const projectId = 'demo-econ-lkp';
initializeApp({ projectId });
const db = getFirestore();
const auth = getAuth();

const seed = buildSeed(new Date());
const docs = seedDocs(seed);
for (let i = 0; i < docs.length; i += 400) {
  const batch = db.batch();
  for (const [path, data] of docs.slice(i, i + 400)) batch.set(db.doc(path), data);
  await batch.commit();
}
for (const [uid, u] of Object.entries(seed.users)) {
  await auth.createUser({ uid, email: u.email, password: 'synthetic-only-123', displayName: u.displayName }).catch((e) => {
    if (e.code !== 'auth/uid-already-exists') throw e;
  });
}
console.log(`seeded ${docs.length} docs and ${Object.keys(seed.users).length} auth users into ${projectId} (emulator)`);
