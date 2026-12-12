// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock) · Reason: P2 login page (Google + email backup)
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile, onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase.js';
import { $, setStatus, firebaseErrorBn, param } from './common.js';

const next = () => {
  const n = param('next');
  return n && /^[a-z]+\.html(\?[\w=&%-]*)?$/.test(n) ? n : 'exams.html'; // only local pages
};
const go = () => location.replace(next());

let signingUp = false;
onAuthStateChanged(auth, (u) => { if (u && !signingUp) go(); });

$('#google').addEventListener('click', async () => {
  setStatus('Google-এ login হচ্ছে…');
  try { await signInWithPopup(auth, new GoogleAuthProvider()); go(); } catch (e) { setStatus(firebaseErrorBn(e), 'error'); }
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
