// Writer: Claude · model claude-opus-5-5 · 2026-12-13 00:44 Asia/Dhaka · Reason: P6 unit tests for the Gemini review fixes (F2, F5, F6, F7, F8, F9)
import { describe, it, expect } from 'vitest';
import { extendPaid, checkPayment, normRef, gradeAttempts, toDhakaInput, fromDhakaInput, canReleaseAt } from '../../src/admin-logic.js';
import { mergeAnswers, safeNext } from '../../src/exam-logic.js';

const D = (s) => new Date(s);

describe('F7 extendPaid at month end (Dhaka calendar)', () => {
  it('31 Jan + 1 month = 28 Feb, not 3 March', () => {
    const r = extendPaid(null, D('2027-01-31T10:00:00+06:00'), 1);
    expect(toDhakaInput(r.coversTo)).toBe('2027-02-28T10:00');
  });
  it('31 Jan 2028 + 1 month = 29 Feb (leap year)', () => {
    expect(toDhakaInput(extendPaid(null, D('2028-01-31T10:00:00+06:00'), 1).coversTo)).toBe('2028-02-29T10:00');
  });
  it('31 Mar + 1 month = 30 Apr; 30 Nov + 3 months = 28 Feb next year', () => {
    expect(toDhakaInput(extendPaid(null, D('2027-03-31T09:00:00+06:00'), 1).coversTo)).toBe('2027-04-30T09:00');
    expect(toDhakaInput(extendPaid(null, D('2026-11-30T09:00:00+06:00'), 3).coversTo)).toBe('2027-02-28T09:00');
  });
  it('late evening Dhaka (still the previous day in UTC) counts on the Dhaka date', () => {
    // 31 Jan 23:30 Dhaka = 31 Jan 17:30 UTC; 1 Feb 01:00 Dhaka = 31 Jan 19:00 UTC
    expect(toDhakaInput(extendPaid(null, D('2027-02-01T01:00:00+06:00'), 1).coversTo)).toBe('2027-03-01T01:00');
  });
  it('12 months is allowed; 13 is not', () => {
    expect(toDhakaInput(extendPaid(null, D('2026-12-13T00:00:00+06:00'), 12).coversTo)).toBe('2027-12-13T00:00');
    expect(() => extendPaid(null, new Date(), 13)).toThrow();
  });
});

describe('F7 exam times are Dhaka time whatever the device zone', () => {
  it('round trip', () => {
    const d = D('2026-12-20T15:30:00+06:00');
    expect(toDhakaInput(d)).toBe('2026-12-20T15:30');
    expect(fromDhakaInput('2026-12-20T15:30').getTime()).toBe(d.getTime());
  });
  it('NEG: bad text gives no date', () => {
    expect(fromDhakaInput('')).toBe(null);
    expect(fromDhakaInput('20/12/2026 3:30')).toBe(null);
  });
});

describe('F2 release only after end + 60 s', () => {
  const e = { status: 'scheduled', endAt: D('2026-12-20T12:00:00+06:00') };
  it('not at end, not 30 s after; yes 60 s after', () => {
    expect(canReleaseAt(e, D('2026-12-20T12:00:00+06:00'))).toBe(false);
    expect(canReleaseAt(e, D('2026-12-20T12:00:30+06:00'))).toBe(false);
    expect(canReleaseAt(e, D('2026-12-20T12:01:00+06:00'))).toBe(true);
  });
  it('NEG: never for a draft or an already released exam', () => {
    expect(canReleaseAt({ ...e, status: 'draft' }, D('2027-01-01'))).toBe(false);
    expect(canReleaseAt({ ...e, status: 'released' }, D('2027-01-01'))).toBe(false);
  });
});

describe('F5 TrxID last 4 may have letters', () => {
  const ok = (refLast4) => checkPayment({ amountBDT: 500, method: 'bkash', refLast4, months: 1 });
  it('accepts 2H1L, lowercase 2h1l (saved as capitals), digits, and empty', () => {
    expect(ok('2H1L')).toEqual([]);
    expect(ok('2h1l')).toEqual([]);
    expect(normRef(' 2h1l ')).toBe('2H1L');
    expect(ok('1234')).toEqual([]);
    expect(ok('')).toEqual([]);
  });
  it('NEG: full TrxID or symbols are refused', () => {
    expect(ok('8K3J2H1L').length).toBe(1);
    expect(ok('A#1!').length).toBe(1);
  });
});

describe('F8 grading ignores inherited names', () => {
  it('constructor / toString / __proto__ answers never count', () => {
    const { graded } = gradeAttempts([{ id: 'a', uid: 'u', answers: { q01: 0, constructor: 1, toString: 0, hasOwnProperty: 2 } }], { q01: 0 });
    expect(graded[0]).toMatchObject({ correctCount: 1, score: 1 });
    const { graded: g2 } = gradeAttempts([{ id: 'b', uid: 'u', answers: { constructor: 1 } }], { q01: 0 }, { negativeMark: 0.25 });
    expect(g2[0].score).toBe(0);
  });
});

describe('F9 merge server answers with this phone backup', () => {
  const ids = ['q01', 'q02', 'q03'];
  it('phone copy wins for real questions; junk is dropped', () => {
    expect(mergeAnswers({ q01: 0 }, { q01: 2, q02: 1, q99: 1, q03: 7, constructor: 1 }, ids)).toEqual({ q01: 2, q02: 1 });
  });
  it('no backup = server answers only; never more answers than questions', () => {
    expect(mergeAnswers({ q01: 0, q02: 3 }, {}, ids)).toEqual({ q01: 0, q02: 3 });
    expect(Object.keys(mergeAnswers({}, { q01: 0, q02: 0, q03: 0, q04: 0 }, ids)).length).toBe(3);
  });
});

describe('F6 login "next" page (cleanUrls)', () => {
  it('accepts site pages with or without .html', () => {
    expect(safeNext('exam?id=ex-live')).toBe('exam?id=ex-live');
    expect(safeNext('exam.html?id=ex-live')).toBe('exam.html?id=ex-live');
    expect(safeNext('exams')).toBe('exams');
  });
  it('NEG: other sites and odd paths go to the exam list', () => {
    for (const n of ['//evil.example', 'https://evil.example', 'javascript:alert(1)', '../x.html', 'exam.html#x', null, ''])
      expect(safeNext(n)).toBe('exams.html');
  });
});
