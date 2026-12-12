// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:44 Asia/Dhaka · Reason: pure UI helpers (no Firebase), shared by public and logged-in pages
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


const ddf = new Intl.DateTimeFormat('bn-BD', { timeZone: 'Asia/Dhaka', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtDate = (d) => (d ? ddf.format(d) : '');
export const LEVEL_BN = { hsc: 'এইচএসসি', honours: 'অনার্স', all: 'সবার জন্য' };
