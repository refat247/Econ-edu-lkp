// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:44 Asia/Dhaka
// Reason: tiny safe Markdown for articles. Parses to plain data, then builds DOM with textContent only
// (no innerHTML), so an article can never inject a script. Supports: ## / ### headings, paragraphs,
// - or * lists, 1. lists, > quotes, **bold**, *italic*, [text](https://link).

export function safeUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' && u.hostname ? u.href : null;
  } catch { return null; }
}

export function parseInline(text) {
  const out = [];
  // P7 #10 (Writer: Claude · claude-opus-5-5 · 2026-12-14 06:10 Asia/Dhaka · Reason: read-only review 2026-12-14):
  // a link address may hold one level of balanced brackets, e.g. https://en.wikipedia.org/wiki/Demand_(economics)
  const re = /\*\*([^*]+)\*\*|\*([^*]+)\*|\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ t: 'text', v: text.slice(last, m.index) });
    if (m[1] != null) out.push({ t: 'b', v: m[1] });
    else if (m[2] != null) out.push({ t: 'i', v: m[2] });
    else {
      const href = safeUrl(m[4]);
      out.push(href ? { t: 'a', v: m[3], href } : { t: 'text', v: m[3] });
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}

export function parseMarkdown(src = '') {
  const blocks = [];
  let para = [];
  let list = null;
  const flushPara = () => { if (para.length) blocks.push({ t: 'p', inline: parseInline(para.join(' ')) }); para = []; };
  const flushList = () => { if (list) blocks.push(list); list = null; };
  for (const raw of String(src).replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    let m;
    if (!line.trim()) { flushPara(); flushList(); continue; }
    if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
      flushPara(); flushList();
      blocks.push({ t: `h${Math.max(2, m[1].length)}`, inline: parseInline(m[2]) });
    } else if ((m = line.match(/^\s*[-*]\s+(.*)$/))) {
      flushPara();
      if (!list || list.t !== 'ul') { flushList(); list = { t: 'ul', items: [] }; }
      list.items.push(parseInline(m[1]));
    } else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
      flushPara();
      if (!list || list.t !== 'ol') { flushList(); list = { t: 'ol', items: [] }; }
      list.items.push(parseInline(m[1]));
    } else if ((m = line.match(/^>\s?(.*)$/))) {
      flushPara(); flushList();
      blocks.push({ t: 'quote', inline: parseInline(m[1]) });
    } else {
      flushList();
      para.push(line.trim());
    }
  }
  flushPara(); flushList();
  return blocks;
}

function inlineNodes(doc, parts) {
  return parts.map((p) => {
    if (p.t === 'text') return doc.createTextNode(p.v);
    const tag = p.t === 'b' ? 'strong' : p.t === 'i' ? 'em' : 'a';
    const n = doc.createElement(tag);
    n.textContent = p.v;
    if (p.t === 'a') { n.href = p.href; n.target = '_blank'; n.rel = 'noopener noreferrer'; }
    return n;
  });
}

export function renderMarkdown(src, doc = document) {
  const frag = doc.createDocumentFragment();
  for (const b of parseMarkdown(src)) {
    let n;
    if (b.t === 'ul' || b.t === 'ol') {
      n = doc.createElement(b.t);
      for (const it of b.items) { const li = doc.createElement('li'); li.append(...inlineNodes(doc, it)); n.append(li); }
    } else {
      n = doc.createElement(b.t === 'quote' ? 'blockquote' : b.t);
      n.append(...inlineNodes(doc, b.inline));
    }
    frag.append(n);
  }
  return frag;
}
