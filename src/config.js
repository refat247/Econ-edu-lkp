// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:44 Asia/Dhaka · Reason: one place for the Firebase web config (demo now; P7 swaps in the real one with owner approval)
export const firebaseConfig = {
  apiKey: 'demo-api-key',
  authDomain: 'demo-econ-lkp.firebaseapp.com',
  projectId: 'demo-econ-lkp',
};
export const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
