// Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:25 Asia/Dhaka (corrected clock)
// Reason: P1-5 guard. Fails if tracked files look like they contain real personal data.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const files = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\n').filter((f) => f && !f.endsWith('package-lock.json') && !f.startsWith('scripts/check-no-real-data'));
const rules = [
  ['BD mobile number', /(?<!\d)(?:\+?88)?01[3-9]\d{8}(?!\d)/],
  ['email outside example domains', /[A-Za-z0-9._%+-]+@(?!example\.(?:test|com)\b)(?!anthropic\.com\b)(?!users\.noreply\.github\.com\b)[A-Za-z0-9.-]+\.[A-Za-z]{2,}/],
  // P6 R2-2 (Claude · claude-opus-5-5 · 2026-12-13 01:05 Asia/Dhaka): an id must hold at least one digit, so words like "TrxID characters" are not flagged.
  ['bKash/Nagad transaction id', /\b(?:TrxID|TxnID)\s*[:#]?\s*(?=[A-Za-z]*\d)[A-Za-z0-9]{8,}\b/i],
];
let bad = 0;
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const [name, re] of rules) {
    const m = text.match(re);
    if (m) { bad += 1; console.error(`${f}: possible ${name}: ${m[0]}`); }
  }
}
console.log(`scanned ${files.length} files, ${bad} finding(s)`);
process.exit(bad ? 1 : 0);
