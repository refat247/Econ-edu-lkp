// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:50 Asia/Dhaka · Reason: P4 unit tests for admin logic and the safe Markdown renderer
import { describe, it, expect } from 'vitest';
import { extendPaid, checkPayment, gradeAttempts, articleIndex, linkIndex, linkKind, makeId, checkExam } from '../../src/admin-logic.js';
import { parseMarkdown, safeUrl } from '../../src/markdown.js';

const D = (s) => new Date(s);

describe('extendPaid', () => {
  it('expired student: access starts today', () => {
    const r = extendPaid(D('2026-12-01T00:00:00Z'), D('2026-12-12T00:00:00Z'), 1);
    expect(r.coversFrom.toISOString()).toBe('2026-12-12T00:00:00.000Z');
    expect(r.coversTo.getMonth()).toBe(0);
  });
  it('active student: new month is added after the current end, not from today', () => {
    const r = extendPaid(D('2027-01-05T00:00:00Z'), D('2026-12-12T00:00:00Z'), 2);
    expect(r.coversFrom.toISOString()).toBe('2027-01-05T00:00:00.000Z');
    expect(r.coversTo > D('2027-03-04T00:00:00Z')).toBe(true);
  });
  it('NEG: 0 or 13 months refused', () => {
    expect(() => extendPaid(null, new Date(), 0)).toThrow();
    expect(() => extendPaid(null, new Date(), 13)).toThrow();
  });
});

describe('checkPayment', () => {
  it('accepts a normal bKash payment with last 4 digits', () => {
    expect(checkPayment({ amountBDT: 500, method: 'bkash', refLast4: '1234', months: 1 })).toEqual([]);
  });
  it('NEG: full transaction id and bad amount are refused', () => {
    expect(checkPayment({ amountBDT: 0, method: 'bkash', refLast4: '8K3J2H1L', months: 1 }).length).toBe(2);
  });
});

describe('gradeAttempts', () => {
  const key = { q01: 0, q02: 1, q03: 2 };
  it('counts correct answers, ignores unknown questions, averages', () => {
    const { graded, stats } = gradeAttempts([
      { id: 'a', uid: 'u1', answers: { q01: 0, q02: 1, q03: 2 } },
      { id: 'b', uid: 'u2', answers: { q01: 3, q09: 1 } },
      { id: 'c', uid: 'u3', answers: {} },
    ], key);
    expect(graded.map((g) => g.score)).toEqual([3, 0, 0]);
    expect(stats).toEqual({ avg: 1, count: 3 });
  });
  it('negative marking subtracts for wrong answers only', () => {
    const { graded } = gradeAttempts([{ id: 'a', uid: 'u', answers: { q01: 0, q02: 0 } }], key, { marksPerQuestion: 1, negativeMark: 0.25 });
    expect(graded[0].score).toBe(0.75);
  });
});

describe('index rebuild', () => {
  it('article index keeps only published, newest first', () => {
    const idx = articleIndex([
      { id: 'a', status: 'published', title_bn: 'ক', level: 'hsc', publishedAt: D('2026-12-01') },
      { id: 'b', status: 'draft', title_bn: 'খ', level: 'hsc' },
      { id: 'c', status: 'published', title_bn: 'গ', level: 'all', publishedAt: D('2026-12-05') },
    ]);
    expect(idx.map((i) => i.id)).toEqual(['c', 'a']);
  });
  it('NEG: link index drops drafts and non-https links', () => {
    const idx = linkIndex([
      { id: '1', status: 'published', url: 'https://example.com/a', title_bn: 'x' },
      { id: '2', status: 'published', url: 'http://example.com/a', title_bn: 'x' },
      { id: '3', status: 'published', url: 'javascript:alert(1)', title_bn: 'x' },
      { id: '4', status: 'draft', url: 'https://example.com/b', title_bn: 'x' },
      { id: '5', status: 'published', url: '', title_bn: 'x' },
    ]);
    expect(idx.map((i) => i.id)).toEqual(['1']);
  });
  it('link kind from address', () => {
    expect(linkKind('https://youtu.be/abc')).toBe('youtube');
    expect(linkKind('https://www.youtube.com/watch?v=x')).toBe('youtube');
    expect(linkKind('https://example.com/a.pdf')).toBe('pdf');
    expect(linkKind('http://example.com')).toBe(null);
  });
  it('makeId gives ascii ids', () => {
    expect(makeId('art', 'Demand Curve 101')).toBe('art-demand-curve-101');
    expect(makeId('art', 'চাহিদা', 1000)).toBe('art-rs');
  });
});

describe('checkExam', () => {
  const q = { stem_bn: 'প্রশ্ন', options_bn: ['ক', 'খ', 'গ', 'ঘ'], answer: 1 };
  const ok = { title_bn: 'পরীক্ষা', batchIds: ['hsc-y1-2028'], startAt: D('2026-12-12T10:00:00Z'), endAt: D('2026-12-12T12:00:00Z'), durationMin: 30, questions: [q] };
  it('accepts a valid exam', () => expect(checkExam(ok)).toEqual([]));
  it('NEG: end before start, duration longer than window, missing answer', () => {
    expect(checkExam({ ...ok, endAt: D('2026-12-12T09:00:00Z') })).toContain('শেষের সময় শুরুর পরে হতে হবে');
    expect(checkExam({ ...ok, durationMin: 180 })).toContain('পরীক্ষার সময় শুরু-শেষের ফাঁকের চেয়ে বেশি');
    expect(checkExam({ ...ok, questions: [{ ...q, answer: undefined }] }).length).toBe(1);
  });
});

describe('safe Markdown', () => {
  it('parses headings, lists, quotes, bold, links', () => {
    const b = parseMarkdown('## শিরোনাম\n\nএটি **মোটা** লেখা।\n\n- এক\n- দুই\n\n> উক্তি\n\n[উৎস](https://example.com)');
    expect(b.map((x) => x.t)).toEqual(['h2', 'p', 'ul', 'quote', 'p']);
    expect(b[1].inline[1]).toEqual({ t: 'b', v: 'মোটা' });
    expect(b[4].inline[0]).toEqual({ t: 'a', v: 'উৎস', href: 'https://example.com/' });
  });
  it('NEG: javascript and http links become plain text; raw HTML stays text', () => {
    const b = parseMarkdown('[x](javascript:alert(1)) [y](http://a.b) <script>alert(1)</script>');
    expect(b[0].inline.some((p) => p.t === 'a')).toBe(false);
    expect(b[0].inline.map((p) => p.v).join('')).toContain('<script>');
    expect(safeUrl('')).toBe(null);
  });
});
