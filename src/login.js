// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock) · Reason: P2 login page (Google + email backup)
// 2026-12-13 02:28 Asia/Dhaka · map C5: popup first, redirect if the popup is blocked; in-app browser notice.
import { GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase.js';
import { $, setStatus, firebaseErrorBn, param } from './common.js';
import { safeNext } from './exam-logic.js';
import { shouldFallbackToRedirect, isInAppBrowser } from './auth-logic.js';

const next = () => safeNext(param('next')); // only local pages (P6 F6: .html optional)
const go = () => location.replace(next());

let signingUp = false;
onAuthStateChanged(auth, (u) => { if (u && !signingUp) go(); });

if (isInAppBrowser(navigator.userAgent)) {
  const n = $('#inapp');
  if (n) n.hidden = false;
}

// Coming back from a redirect sign-in: a successful login is picked up by onAuthStateChanged; show errors here.
getRedirectResult(auth).catch((e) => setStatus(firebaseErrorBn(e), 'error'));

$('#google').addEventListener('click', async () => {
  setStatus('Google-এ login হচ্ছে…');
  const provider = new GoogleAuthProvider();
  try { await signInWithPopup(auth, provider); go(); } catch (e) {
    if (!shouldFallbackToRedirect(e?.code)) { setStatus(firebaseErrorBn(e), 'error'); return; }
    setStatus('Popup খোলা যায়নি, পুরো পাতায় Google login খোলা হচ্ছে…');
    try { await signInWithRedirect(auth, provider); } catch (e2) { setStatus(firebaseErrorBn(e2), 'error'); }
  }
});

$('#login-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  setStatus('Login হচ্ছে…');
  try { await signInWithEmailAndPassword(auth, f.email.value.trim(), f.password.value); go(); } catch (e) { setStatus(firebaseErrorBn(e), 'error'); }
});

$('#signup-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  setStatus('Account তৈরি হচ্ছে…');
  signingUp = true;
  try {
    const cred = await createUserWithEmailAndPassword(auth, f.email.value.trim(), f.password.value);
    await updateProfile(cred.user, { displayName: f.name.value.trim().slice(0, 80) });
    go();
  } catch (e) { signingUp = false; setStatus(firebaseErrorBn(e), 'error'); }
});
