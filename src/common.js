// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:33 Asia/Dhaka (corrected clock) · Reason: shared helpers for P2 pages
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from './firebase.js';

export const BN = '০১২৩৪৫৬৭৮৯';
export const bnNum = (n) => String(n).replace(/\d/g, (d) => BN[d]);
export const $ = (sel) => document.querySelector(sel);

// Safe element builder: text is always set with textContent (no HTML injection).
export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

const dtf = new Intl.DateTimeFormat('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
export const fmtTime = (d) => (d ? dtf.format(d) : '');
export const toDate = (ts) => (ts && typeof ts.toDate === 'function' ? ts.toDate() : ts || null);

export function isPaid(profile, now = new Date()) {
  const until = toDate(profile?.paidUntil);
  return profile?.role === 'student' && until && until > now;
}

export function setStatus(text, kind = 'info') {
  const box = $('#status');
  if (!box) return;
  box.textContent = text;
  box.dataset.kind = kind;
  box.hidden = !text;
}

export function firebaseErrorBn(e) {
  const code = e?.code || '';
  if (code.includes('permission-denied')) return 'এই অংশ দেখার অনুমতি নেই।';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Email বা password ঠিক নেই।';
  if (code.includes('email-already-in-use')) return 'এই email দিয়ে আগেই account আছে। Login করুন।';
  if (code.includes('weak-password')) return 'Password অন্তত ৬ অক্ষরের দিন।';
  if (code.includes('too-many-requests')) return 'অনেকবার চেষ্টা হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন।';
  if (code.includes('popup-closed')) return 'Google login-এর window বন্ধ হয়ে গেছে।';
  if (code.includes('network') || code.includes('unavailable')) return 'Internet সংযোগ পাওয়া যাচ্ছে না।';
  return 'কিছু একটা ঠিকমতো হয়নি। আবার চেষ্টা করুন।';
}

// Waits for login, makes sure users/{uid} exists (first login → 'pending'), returns { user, profile }.
export function requireUser() {
  return new Promise((resolve) => {
    const stop = onAuthStateChanged(auth, async (user) => {
      stop();
      if (!user) {
        location.replace(`login.html?next=${encodeURIComponent(location.pathname.replace(/^\//, '') + location.search)}`);
        return;
      }
      const ref = doc(db, 'users', user.uid);
      let snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          displayName: (user.displayName || (user.email || '').split('@')[0] || 'শিক্ষার্থী').slice(0, 80),
          email: user.email,
          role: 'pending',
          createdAt: serverTimestamp(),
        });
        snap = await getDoc(ref);
      }
      renderHeader(snap.data());
      resolve({ user, profile: snap.data() });
    });
  });
}

function renderHeader(profile) {
  const slot = $('#who');
  if (!slot) return;
  slot.replaceChildren(
    el('span', { class: 'who-name' }, profile?.displayName || ''),
    el('button', { type: 'button', class: 'link', onclick: async () => { await signOut(auth); location.replace('login.html'); } }, 'বের হন'),
  );
}

export const param = (k) => new URLSearchParams(location.search).get(k);
