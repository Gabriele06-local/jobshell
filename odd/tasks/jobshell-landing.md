# jobshell-landing
Objective: turn jobshell.dev `/` into a platform-validation landing with waitlist and public counter; old home moves to `/app/`.
Branch: feature/jobshell-landing-claude (from main, no develop exists). Runner: `node --test "scripts/tests/*.test.mjs"`.

## Specs
- S1 New home `/` is the landing, IT default, EN/ES selector, full translations.
- S2 Old home reachable and working at `/app/` with downloads; two-way navigation.
- S3 Waitlist: name, email, role, optional city, interests, mandatory unticked GDPR consent, no password.
- S4 Counter: real sign-ups only, count-up, per-role bars, latest as initials/role/city, never the email; empty state "Sii il primo ad aderire".
- S5 Duplicate -> "sei già dei nostri"; invalid email -> clear message; honeypot; basic rate limit.
- S6 Existing stack only (static site, Pages); local demo without services or keys; document production needs.

## Tasks
- T1 (S3-S5) waitlist functions + D1 schema + tests — inline
- T2 (S1,S2,S4,S6) landing, /app move, i18n, dev server, docs — inline

## Log
L1: user request: "Landing Jobshell dentro jobshell.dev" mega-prompt (full autonomy, GitFlow branch feature/jobshell-landing-[qwen|claude], no merge, no deploy).
