// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · Reason: shared test setup
import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { buildSeed, seedDocs } from '../../seed/data.mjs';

export async function setup() {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080').split(':');
  const env = await initializeTestEnvironment({
    projectId: 'demo-econ-lkp',
    firestore: { rules: readFileSync(process.env.RULES_FILE || 'firestore.rules', 'utf8'), host, port: Number(port) },
  });
  return env;
}

export async function loadSeed(env) {
  await env.clearFirestore();
  const seed = buildSeed(new Date());
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore();
    const docs = seedDocs(seed);
    for (let i = 0; i < docs.length; i += 400) {
      const b = db.batch();
      for (const [path, data] of docs.slice(i, i + 400)) b.set(db.doc(path), data);
      await b.commit();
    }
  });
  return seed;
}

export const as = (env, uid) => env.authenticatedContext(uid, { email: `${uid}@example.test` }).firestore();
export const anon = (env) => env.unauthenticatedContext().firestore();
export async function put(env, path, data) {
  await env.withSecurityRulesDisabled((ctx) => ctx.firestore().doc(path).set(data));
}
