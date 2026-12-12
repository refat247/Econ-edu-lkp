// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:46 Asia/Dhaka · Reason: P3 home page: newest 3 articles from the same index doc (1 read)
import { $, el, toDate } from './ui.js';
import { loadIndex } from './public-data.js';
import { setCanonical } from './seo.js'; // 2026-12-13 02:30 Asia/Dhaka · map C11

setCanonical();

(async () => {
  try {
    const items = (await loadIndex('articles')).sort((a, b) => (toDate(b.publishedAt) || 0) - (toDate(a.publishedAt) || 0)).slice(0, 3);
    $('#latest').replaceChildren(...items.map((a) => el('li', { class: 'card' },
      el('a', { href: `article.html?id=${encodeURIComponent(a.id)}` }, a.title_bn), el('p', { class: 'muted' }, a.summary_bn || ''))));
  } catch {
    $('#latest').replaceChildren(el('li', { class: 'muted' }, 'নতুন লেখা আনা যায়নি।'));
  }
})();
