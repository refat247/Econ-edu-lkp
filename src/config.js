// Writer: Claude · model claude-sonnet-5-5 · 2026-12-15 00:59 Asia/Dhaka · Reason: owner approved the fix so local emulator tests (project demo-econ-lkp) work again while the live site uses the real project economics-point; the web config is public, not a secret.
export const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
// Emulator data is seeded under demo-econ-lkp (seed/seed.mjs), so localhost must use that id.
export const firebaseConfig = {
  apiKey: 'AIzaSyA9FiLEUmmt4WBsl3Z-0oN9fwNBanCWwVM',
  authDomain: 'economics-point.firebaseapp.com',
  projectId: isLocal ? 'demo-econ-lkp' : 'economics-point',
  appId: '1:823549515180:web:b1e90825a3118b2c7f9609',
};
