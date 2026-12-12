// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:46 Asia/Dhaka · Reason: P3 article list (1 read: siteIndex/articles), level filter on the device
import { $, el, bnNum, toDate, fmtDate, LEVEL_BN } from './ui.js';
import { loadIndex } from './public-data.js';
import { setCanonical } from './seo.js'; // 2026-12-13 02:30 Asia/Dhaka · map C11

setCanonical();

const list = $('#article-list');
let items = [];

function show(level) {
  const rows = items.filter((a) => level === 'all' || a.level === level || a.level === 'all');
  list.replaceChildren(...(rows.length ? rows.map((a) => el('li', { class: 'card', 'data-article': a.id },
    el('div', { class: 'card-head' }, el('h2', {}, el('a', { href: `article.html?id=${encodeURIComponent(a.id)}` }, a.title_bn)),
      el('span', { class: 'badge' }, LEVEL_BN[a.level] || '')),
    el('p', {}, a.summary_bn || ''),
    el('p', { class: 'muted' }, fmtDate(toDate(a.publishedAt))))) : [el('li', { class: 'muted' }, 'এই ভাগে এখনো লেখা নেই।')]));
  for (const b of document.querySelectorAll('[data-level]')) b.setAttribute('aria-pressed', String(b.dataset.level === level));
  $('#count').textContent = `${bnNum(rows.length)}টি লেখা`;
}

for (const b of document.querySelectorAll('[data-level]')) b.addEventListener('click', () => show(b.dataset.level));

(async () => {
  try {
    items = (await loadIndex('articles')).sort((a, b) => (toDate(b.publishedAt) || 0) - (toDate(a.publishedAt) || 0));
    show(new URLSearchParams(location.search).get('level') || 'all');
  } catch {
    list.replaceChildren(el('li', { class: 'notice', 'data-kind': 'warn' }, 'লেখার তালিকা আনা যায়নি। একটু পরে আবার চেষ্টা করুন।'));
  }
})();
