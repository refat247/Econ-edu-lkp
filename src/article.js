// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:46 Asia/Dhaka · Reason: P3 one article (1 read). Body rendered with the safe Markdown renderer.
import { $, el, bnNum, toDate, fmtDate, LEVEL_BN } from './ui.js';
import { loadArticle } from './public-data.js';
import { renderMarkdown } from './markdown.js';
import { setCanonical, setDescription, setArticleJsonLd } from './seo.js'; // 2026-12-13 02:30 Asia/Dhaka · map C11

function headNoindex() { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.append(m); }

const id = new URLSearchParams(location.search).get('id');
const box = $('#article');
(async () => {
  try {
    const a = await loadArticle(id);
    if (!a) {
      document.title = 'লেখা পাওয়া যায়নি · অর্থনীতি পাঠ';
      headNoindex();
      box.replaceChildren(el('h1', {}, 'লেখাটি পাওয়া যায়নি'), el('p', {}, el('a', { href: 'articles.html' }, 'সব লেখা দেখুন')));
    } else {
      document.title = `${a.title_bn} · অর্থনীতি পাঠ`;
      const url = setCanonical(id);
      setDescription(a.summary_bn);
      setArticleJsonLd(a, url);
      const body = el('div', { class: 'prose', 'data-testid': 'article-body' });
      body.append(renderMarkdown(a.body_md || ''));
      box.replaceChildren(
        el('p', { class: 'muted' }, el('a', { href: 'articles.html' }, '← সব লেখা')),
        el('h1', {}, a.title_bn),
        el('p', { class: 'muted' }, [LEVEL_BN[a.level], fmtDate(toDate(a.publishedAt)), a.readingMinutes ? `পড়তে ${bnNum(a.readingMinutes)} মিনিট` : ''].filter(Boolean).join(' · ')),
        body,
      );
    }
  } catch {
    box.replaceChildren(el('p', { class: 'notice', 'data-kind': 'warn' }, 'লেখাটি আনা যায়নি। Internet দেখে আবার চেষ্টা করুন।'));
  }
})();
