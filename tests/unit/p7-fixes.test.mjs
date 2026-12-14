// Writer: Claude · model claude-opus-5-5 · 2026-12-14 06:10 Asia/Dhaka · Reason: P7 unit tests for the read-only review 2026-12-14 (#3 #4 #9 #10)
import { describe, it, expect } from 'vitest';
import { saveDelay, canStillWrite, clockLeft, LAST_MINUTES_MS } from '../../src/exam-logic.js';
import { parseInline } from '../../src/markdown.js';

const MIN = 60 * 1000;

describe('#4 saveDelay: last 2 minutes save at once', () => {
  it('normal wait when plenty of time is left', () => {
    expect(saveDelay(0, 10 * MIN, 2500)).toBe(2500);
  });
  it('no wait at exactly 2 minutes left and below', () => {
    expect(saveDelay(0, LAST_MINUTES_MS, 2500)).toBe(0);
    expect(saveDelay(0, 30 * 1000, 2500)).toBe(0);
  });
  it('NEG: past the deadline still never waits (the write goes now or not at all)', () => {
    expect(saveDelay(5 * MIN, 4 * MIN, 2500)).toBe(0);
  });
});

describe('#4 #9 canStillWrite matches the rules (deadline + 60 s grace)', () => {
  it('inside the grace: yes', () => {
    expect(canStillWrite(10 * MIN + 59 * 1000, 10 * MIN, MIN)).toBe(true);
    expect(canStillWrite(10 * MIN + MIN, 10 * MIN, MIN)).toBe(true);
  });
  it('NEG: one millisecond after the grace: no', () => {
    expect(canStillWrite(10 * MIN + MIN + 1, 10 * MIN, MIN)).toBe(false);
  });
});

describe('#3 clockLeft countdown text', () => {
  it('minutes and seconds', () => {
    expect(clockLeft(65 * 1000)).toBe('01:05');
  });
  it('hours when an hour or more is left', () => {
    expect(clockLeft(3 * 3600 * 1000 + 2 * MIN + 9 * 1000)).toBe('3:02:09');
  });
  it('NEG: never negative', () => {
    expect(clockLeft(-5000)).toBe('00:00');
  });
});

describe('#10 Markdown link with brackets in the address', () => {
  it('keeps the whole Wikipedia address', () => {
    const parts = parseInline('দেখুন [চাহিদা](https://en.wikipedia.org/wiki/Demand_(economics)) এখানে');
    const a = parts.find((p) => p.t === 'a');
    expect(a.href).toBe('https://en.wikipedia.org/wiki/Demand_(economics)');
    expect(parts.at(-1)).toEqual({ t: 'text', v: ' এখানে' });
  });
  it('a link inside round brackets still closes at the right place', () => {
    const parts = parseInline('([সূত্র](https://example.com/a))');
    expect(parts.find((p) => p.t === 'a').href).toBe('https://example.com/a');
    expect(parts.at(-1)).toEqual({ t: 'text', v: ')' });
  });
  it('NEG: javascript: inside brackets is still not a link', () => {
    const parts = parseInline('[x](javascript:alert(1))');
    expect(parts.some((p) => p.t === 'a')).toBe(false);
  });
});
