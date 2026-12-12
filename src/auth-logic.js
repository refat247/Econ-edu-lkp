// Writer: Claude · model claude-opus-5-5 · 2026-12-13 02:28 Asia/Dhaka · Reason: map C5 (donor: own Ajoy site admin.js L810–L907 @4b7cca3)
// Pure helpers for Google sign-in, unit-tested. No Firebase import here.

// Popup errors after which a full-page redirect sign-in is the better try.
const REDIRECT_CODES = new Set([
  'auth/popup-blocked',
  'auth/operation-not-supported-in-this-environment',
  'auth/web-storage-unsupported',
]);
export function shouldFallbackToRedirect(code) {
  return REDIRECT_CODES.has(String(code || ''));
}

// Google refuses sign-in inside in-app browsers (Facebook, Messenger, Instagram and similar).
// Students often open links from Messenger, so the page tells them to open it in Chrome instead.
export function isInAppBrowser(ua) {
  return /FBAN|FBAV|FB_IAB|Messenger|Instagram|Line\/|; wv\)/i.test(String(ua || ''));
}
