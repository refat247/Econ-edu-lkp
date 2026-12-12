// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock) · Reason: P1-4 seed shape check
import { describe, it, expect } from 'vitest';
import { buildSeed, seedDocs, GROUPS } from '../../seed/data.mjs';

describe('synthetic seed matches the v0.2 plan', () => {
  const s = buildSeed(new Date('2026-12-12T12:00:00Z'));
  const students = Object.values(s.users).filter((u) => u.role !== 'admin');
  const now = new Date('2026-12-12T12:00:00Z');
  const paid = students.filter((u) => u.role === 'student' && u.paidUntil > now);
  it('1 admin, 24 students, 4 batches', () => {
    expect(Object.values(s.users).filter((u) => u.role === 'admin')).toHaveLength(1);
    expect(students).toHaveLength(24);
    expect(Object.keys(s.batches)).toHaveLength(4);
  });
  it('current paid HSC = 12 second-year + 3 first-year (owner Q7)', () => {
    expect(paid.filter((u) => u.batchId === 'hsc-y2-2027')).toHaveLength(12);
    expect(paid.filter((u) => u.batchId === 'hsc-y1-2028')).toHaveLength(3);
    expect(GROUPS.pending).toHaveLength(4);
    expect(GROUPS.expiredHscY2).toHaveLength(3);
  });
  it('12 articles (2 drafts), 15 links (2 drafts), 4 exams, 40 questions', () => {
    expect(Object.keys(s.articles)).toHaveLength(12);
    expect(Object.values(s.articles).filter((a) => a.status === 'draft')).toHaveLength(2);
    expect(Object.keys(s.links)).toHaveLength(15);
    expect(Object.values(s.links).filter((a) => a.status === 'draft')).toHaveLength(2);
    expect(Object.keys(s.exams)).toHaveLength(4);
    expect(Object.values(s.questions).reduce((n, q) => n + Object.keys(q).length, 0)).toBe(40);
  });
  it('payments ~30, attempts ~25, deterministic', () => {
    expect(Object.keys(s.payments).length).toBeGreaterThanOrEqual(28);
    expect(Object.keys(s.attempts).length).toBeGreaterThanOrEqual(24);
    expect(JSON.stringify(buildSeed(now))).toBe(JSON.stringify(s));
  });
  it('no correct answer stored inside question documents', () => {
    for (const qs of Object.values(s.questions)) for (const q of Object.values(qs)) {
      expect(Object.keys(q).sort()).toEqual(['marks', 'options_bn', 'order', 'stem_bn']);
    }
  });
  it('index docs list only published items', () => {
    expect(s.siteIndex.articles.items).toHaveLength(10);
    expect(s.siteIndex.links.items).toHaveLength(13);
    expect(seedDocs(s).length).toBeGreaterThan(100);
  });
});
