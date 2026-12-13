// Writer: Claude · model claude-opus-5-5 · 2026-12-14 05:46 Asia/Dhaka · Reason: owner asked (05:44) for GitHub hosting "for now".
// GitHub Pages demo only (never in the Firebase build): login, exams, result and teacher pages need Firebase,
// which is not set up yet, so these pages show a plain notice instead of a broken form.
const main = document.querySelector('main');
if (main) {
  const h1 = document.createElement('h1');
  h1.textContent = 'এই অংশ এখনো চালু হয়নি';
  const p1 = document.createElement('p');
  p1.textContent = 'এটি অর্থনীতি পাঠ-এর নমুনা (demo)। Login, পরীক্ষা আর শিক্ষকের পাতা Firebase চালু হলে কাজ করবে।';
  const p2 = document.createElement('p');
  p2.textContent = 'এখন নমুনা লেখা আর লিংক দেখা যাবে।';
  const p3 = document.createElement('p');
  const home = document.createElement('a');
  home.className = 'btn primary'; home.href = 'index.html'; home.textContent = 'প্রথম পাতায় যান';
  const list = document.createElement('a');
  list.className = 'btn'; list.href = 'articles.html'; list.textContent = 'সব লেখা';
  p3.append(home, ' ', list);
  main.replaceChildren(h1, p1, p2, p3);
  main.dataset.demoLocked = 'true';
}
