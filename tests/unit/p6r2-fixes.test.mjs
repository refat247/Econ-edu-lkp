// Writer: Claude · model claude-opus-5-5 · 2026-12-13 01:06 Asia/Dhaka · Reason: unit tests for Gemini round-2 fixes R2-1, R2-3
import { describe, it, expect } from 'vitest';
import { skewFromHeaders, examBackupKeys } from '../../src/exam-logic.js';

const T = Date.parse('2026-12-13T10:00:00Z');

describe('R2-1 server clock counts the CDN Age header', () => {
  it('phone clock right, fresh response: no skew', () => {
    expect(skewFromHeaders(new Date(T).toUTCString(), null, T - 100, T + 100)).toBe(0);
  });
  it('phone clock right, CDN copy 300 s old with Age 300: still no skew (was −5 min before the fix)', () => {
    expect(skewFromHeaders(new Date(T - 300000).toUTCString(), '300', T - 100, T + 100)).toBe(0);
  });
  it('phone clock 3 minutes slow: skew about +3 minutes, with or without a CDN copy', () => {
    const phone = T - 180000;
    expect(Math.abs(skewFromHeaders(new Date(T).toUTCString(), '0', phone, phone) - 180500)).toBeLessThan(1000);
    expect(Math.abs(skewFromHeaders(new Date(T - 120000).toUTCString(), '120', phone, phone) - 180500)).toBeLessThan(1000);
  });
  it('missing or bad headers: no skew, and a bad Age is ignored', () => {
    expect(skewFromHeaders(null, null, T, T)).toBe(0);
    expect(skewFromHeaders('not a date', '5', T, T)).toBe(0);
    expect(skewFromHeaders(new Date(T).toUTCString(), 'abc', T, T)).toBe(0);
    expect(skewFromHeaders(new Date(T).toUTCString(), '-50', T, T)).toBe(0);
  });
});

describe('R2-3 logout removes only this student\'s answer copies', () => {
  const keys = ['exam_ex-live_uidA', 'exam_ex-closed_uidA', 'exam_ex-live_uidB', 'theme', 'exam_ex-live_uidAA', 'firebase:authUser'];
  it('picks every exam backup of uidA and nothing else', () => {
    expect(examBackupKeys(keys, 'uidA')).toEqual(['exam_ex-live_uidA', 'exam_ex-closed_uidA']);
  });
  it('no uid: removes nothing', () => {
    expect(examBackupKeys(keys, '')).toEqual([]);
    expect(examBackupKeys(keys, undefined)).toEqual([]);
  });
});
