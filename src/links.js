// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:46 Asia/Dhaka · Reason: P3 useful links (1 read: siteIndex/links). Only https links are shown; each opens in a new tab.
import { $, el, LEVEL_BN } from './ui.js';
import { loadIndex, cleanLinks } from './public-data.js';
import { setCanonical } from './seo.js'; // 2026-12-13 02:30 Asia/Dhaka · map C11

setCanonical();

const KIND_BN = { youtube: 'YouTube ভিডিও', website: 'ওয়েবসাইট', pdf: 'PDF' };
const list = $('#link-list');
(async () => {
  try {
    const items = cleanLinks(await loadIndex('links'));
    list.replaceChildren(...(items.length ? items.map((l) => el('li', { class: 'card', 'data-link': l.id },
      el('div', { class: 'card-head' },
        el('a', { href: l.href, target: '_blank', rel: 'noopener noreferrer' }, l.title_bn),
        el('span', { class: `badge ${l.kind === 'youtube' ? 'yt' : ''}` }, KIND_BN[l.kind] || 'লিংক')),
      el('p', { class: 'muted' }, [LEVEL_BN[l.level], new URL(l.href).hostname].filter(Boolean).join(' · ')))) : [el('li', { class: 'muted' }, 'এখনো কোনো লিংক নেই।')]));
  } catch {
    list.replaceChildren(el('li', { class: 'notice', 'data-kind': 'warn' }, 'লিংকের তালিকা আনা যায়নি।'));
  }
})();
