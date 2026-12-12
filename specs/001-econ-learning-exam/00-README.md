> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: v0.2 freeze — owner ১৩টিতেই yes দিয়েছেন (12-12 23:17)
> Writer: Claude · model claude-opus-5-5 · 2026-12-12 23:20 Asia/Dhaka · কারণ: Economics শিক্ষকের website-এর spec pack (KOS ECON-EDU-LKP-2026, L1, no code)

# ECON-EDU-LKP — Spec pack v0.2 FROZEN

Status: **v0.2 FROZEN** (owner: "YES … YES GO", 2026-12-12 23:17 Asia/Dhaka)। Grill round 1-এর ১৩টি recommendation গ্রহণ; Q7: বর্তমান ১৫ paid = ১২ HSC ২য় বর্ষ + ৩ HSC ১ম বর্ষ। P1 (private repo econ-edu-lkp, emulator rules test, synthetic data) অনুমোদিত। Real Firebase project / deploy (P7) আলাদা approval লাগবে।
KOS tracker: https://app.notion.com/p/434b9b7bab6e81c8aeddcd9c8dc43f5c

| File | কী আছে |
| --- | --- |
| 01-grill-round-1.md | আপনার কাছে ১৩টি প্রশ্ন, প্রতিটিতে আমার recommendation |
| 02-research.md | Firebase free (Spark) plan-এর limit, official source সহ; কোন skill/repo কী কাজে লাগল |
| 03-constitution.md | spec-kit ধাঁচের project নিয়ম (সব phase-এ মানতে হবে) |
| 04-spec.md | spec-kit spec: user story, acceptance, requirement |
| 05-data-model.md | Firestore schema (collections, fields, কে পড়বে/লিখবে) |
| 06-firestore.rules.sketch | Security rules-এর খসড়া (untested sketch, code নয়) |
| 07-synthetic-data-plan.md | নকল (synthetic) data কী থাকবে |
| 08-plan-and-tasks.md | spec-kit plan + phase-ভিত্তিক build plan + tasks |

Skill ও repo (মনে রাখার জন্য):
- engineering-knowledge-hub (আপনার নিজের, refat247/engineering-knowledge-hub-skill) — kickoff, donor reuse, PRR
- github/spec-kit @425e9b1 — spec → plan → tasks কাঠামো (constitution/spec/plan/tasks template)
- mattpocock/skills grill-me → grilling @8497ce4 — round করে প্রশ্ন, প্রতিটিতে recommendation, "yes" মানে recommendation গ্রহণ
- heydamir/unslop @896748a (CC BY 4.0) — UI তৈরির পরে "AI-looking" design সরানো; আগে direction, তারপর ৯টি pass
