<!-- Writer: Claude · model claude-opus-5-5 · 2026-12-14 04:13 Asia/Dhaka · কারণ: owner-এর "শুরু করো" (2026-12-14 04:09) — খ দলের C10।
     unslop (heydamir/unslop @896748a, CC BY 4.0) পদ্ধতি: আগে audit ও direction, owner দেখার পরে ৯টি pass। এই file শুধু audit; কোনো edit হয়নি। -->
# C10 unslop audit (DRAFT, edit হয়নি)

ভিত্তি: branch `claude/econ-kha-design`, খ নকশা বসানোর পরের অবস্থা (e7853ec + C9)। উৎস: `public/assets/app.css`, ৯টি page-এর লেখা, 360px ছবি।
নিয়মের ভিত্তি: unslop README (৯ pass ক্রম: Spacing → Color → Icons → Copy → Type → Layout → Details → Visuals → Motion; উদাহরণ: বেগুনি gradient, glow, emoji label, চিৎকার করা copy, অসমান spacing)। বাংলার জন্য আলাদা নিয়ম নেই; CJK নিয়ম কাছাকাছি ধরা হয়েছে।

| Pass | যা পাওয়া গেল | কোথায় | মাত্রা |
|---|---|---|---|
| 1 Spacing | ১২ রকম মান (2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 28px), কোনো scale নেই | app.css জুড়ে | মাঝারি |
| 2 Color | gradient বা glow নেই; রঙের অর্থ শব্দসহ (C6) | — | ঠিক আছে |
| 3 Icons | emoji নেই; শুধু "←" লেখা | পেছনে যাওয়ার link | ঠিক আছে |
| 4 Copy | চিৎকার বা "!" নেই। তবে ছাত্রদের লেখায় ইংরেজি শব্দ মেশানো: "access চালু", "Login", "page-এ" | home, আমার পরীক্ষা, exam | ছোট (শব্দ বাছাই আপনার) |
| 5 Type | ১৫ রকম font-size (13px থেকে 2.2rem); weight ৩টি (৪০০/৬০০/৭০০) ঠিক আছে | app.css | মাঝারি |
| 6 Layout | home = রঙিন hero বাক্স + একই রকম card-এর সারি; সব কিছু border + shadow card | home, তালিকা page | মাঝারি (template-এর মতো লাগে) |
| 7 Details | border-radius ৬ রকম (4/8/10/12/14/99px); কোনো নিজস্ব চিহ্ন (signature) নেই | app.css | ছোট |
| 8 Visuals | লেখার ভেতরে graph বা result-এ ছোট chart নেই; কোনো চকচকে ছবিও নেই (ভালো) | article, result | সুযোগ |
| 9 Motion | animation নেই; reduced-motion মানা হয় | — | ঠিক আছে |

## প্রস্তাবিত direction (08-plan-এর খসড়া থেকে, আপনার মত লাগবে)
- Character: ধীরস্থির, যত্নশীল, ক্লাসরুমের মতো পরিচিত।
- World: খাতার রুলটানা কাগজ, চক-বোর্ড, চাহিদা-যোগান graph-এর কালি।
- Moments: result page-এ নিজের score-এর ছোট bar (CSS দিয়ে, বাইরের library নয়)।
- Signature: বড় শিরোনামের নিচে হাতে আঁকা চাহিদা-যোগান রেখার মতো underline (ছোট SVG, এই site থেকে)।

## Edit হলে যা বদলাবে (৯ pass)
spacing scale ৪/৮/১২/১৬/২৪/৩২px; font-size ৬ ধাপ; radius ২টি (৮px ও pill); home-এ hero বাক্সের বদলে সাদামাটা শিরোনাম + রুলটানা রেখা; signature underline; result-এ score bar; লেখায় ইংরেজি শব্দ আপনার বাছাই অনুযায়ী।
Rubric v1.0-এর B/C/D সারি আবার চালানো হবে। unslop ব্যবহার করলে README-তে CC BY 4.0 attribution লাইন লাগবে।
