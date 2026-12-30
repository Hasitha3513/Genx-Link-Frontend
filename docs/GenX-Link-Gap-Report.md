# GenX Link frontend comparison and gap report

31 December 2026 · Frontend review · [GitHub comparison](https://github.com/Hasitha3513/Genx-Link-Frontend/compare/8b018c9...6702103)

## ප්‍රධාන සොයාගැනීම

Live version 6 සහ GitHub SaaS feature branch එකේ tracked files 55ම සමානයි. Main branch එක පමණක් ගත්තොත් කලින් සකස් කළ SaaS වෙනස්කම් නැති වෙනවා. ඒ නිසා නව වැඩ සඳහා 6702103 භාවිත කළා.

| Source inspected | Commit | Files | Git tree |
|---|---|---:|---|
| GitHub main | 8b018c9 | 53 | bfcea0c19c141ff167effbf4642f317a8aa95516 |
| GitHub feature/genx-link-saas-standards | 6702103 | 55 | 0b23a48268002c495fc7a4837729202f5c4ee4c1 |
| Hosted source checkout, release 6 | 951ccc1 | 55 | 0b23a48268002c495fc7a4837729202f5c4ee4c1 |

The equal trees include the generated application bundle. They do not compare different browsers' saved customer records. The current review uses the hosted source, not a copy of a customer database.

## File comparison before this change

Git reported 774 insertions and 169 deletions across nine paths from main to the previous feature branch. The other 46 paths were identical.

| Relative path | Change already present in release 6 |
|---|---|
| SAAS-ALIGNMENT.md | Added reference and limits |
| app.jsx | Company KPI filters, sector search and renewal controls |
| billing.js | Calendar charges, receipts, payment holds and continuous coverage |
| billing.jsx | Forecast, monthly form and settlement controls |
| dist/app.js | Regenerated browser bundle |
| src/identity/Access.tsx | Company greeting |
| src/identity/login.ts | Restricted operator selection |
| store.js | Re-evaluate paid intervals when loading |
| tests/subscription.test.ts | Added 11 billing and access cases |

## Findings before implementation

Based on [SAAS-Standards revision 9](https://github.com/Hasitha3513/SAAS-Standards/tree/60d5cc9adcc272cd8d5c901618c2b5e7f8eed0ff/GenX-SaaS-Architecture/Saas), chapters 10, 11, 20, 41, 45, 47 and 52.

| Priority | Reproduction and consequence | Frontend acceptance condition |
|---|---|---|
| High · recovery | Sign out with a managed account. Login only offers credentials. An administrator can assign a temporary password without an associated case. | Submit a neutral request, deduplicate it, show a GenX notification, review in the correct company, and close after mandatory replacement. Protect owner accounts. |
| High · session | Verify an account and replace its credential before calling startSession. The original check compared only membership eligibility and ID. | Reject changed credentials or roles before opening a session. |
| High · access | Click Suspend in Companies. Access changes immediately with no reason or record of the actual operator. | Require review and a reason. Preserve expiry and reject a stale decision or self-suspension. |
| High · finance | Simulate an unknown debit. The UI blocks all payment entry, including evidence for a deposit that has already arrived. | Hold verified bank funds, keep collection blocked, apply provider results first, allocate once and show remaining credit separately. |
| Medium · operational visibility | A held invoice cannot be reviewed by filtering for unapplied cash after provider resolution. | Keep excess visible for review while preserving the original invoice amount. |

## Scope retained

The existing local demo uses browser storage and sample operator identities. Separate provider authentication, independent ownership verification, cross-device delivery, live payments, atomic concurrent transactions, multiple simultaneous provider attempts, tax approval, permanent audit retention and isolated tenant databases require backend work. No real refund or password delivery occurs here. Do not enter real credentials or banking details. The 30 ERP modules remain in scope for regression checks.

## Implementation and verification

Branch `feature/genx-link-recovery-reconciliation` starts at 6702103. The original branches and hosted release are unchanged.

| Finding | Implemented behavior | Verification |
|---|---|---|
| Recovery | Forgot password on sign-in, Companies recovery inbox, tenant Access preview queue, identity confirmation and mandatory replacement. Repeated open requests share a case. Owner requests stay flagged for external review. | Browser test completes the cashier journey. Unit tests cover owner protection, administrator review and unknown identities. |
| Stale sign-in | The verified member ID, role and credential version must still match at session creation. | Both credential replacement and role change cause rejection. |
| Company status | Suspend or Resume opens a confirmation form. The operator, timestamp, reason and resulting status appear in Access history. | Both transitions passed. Tests reject stale decisions, blank reasons and changing the operator's own company. |
| Bank evidence | Incoming deposits are distinct from collection attempts. Pending funds are held. Confirmed receipts are applied first. An excess remains a review item in the Reconciliation filter. | A simulated LKR 20 debit plus a verified LKR 100 deposit against LKR 100 leaves LKR 20 for review. Tested success and failure in both arrival orders for a single debit. |
| Compatibility | Existing storage and invoice fields remain readable. New fields are optional. | Type check, production build, 135 Node tests, 45 Vitest tests, seven existing UI scripts and Chromium journeys at 390 and 1280 px passed. |

Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:ui`, then `node tests/review-browser.cjs` with Playwright Chromium installed or CHROMIUM_PATH set. The browser test uses a loopback server and disposable data. The UI suite covered 30 modules, 120 views, 60 forms, 91 report tabs and 30 settings saves. These are frontend checks only.

## Follow-up priorities

1. Move authorization, recovery and independent approvals to verified provider and tenant identities. Enforce tenant routing at the service boundary.
2. Add provider and bank evidence verification, durable idempotency keys, independent finance review and a ledger for unapplied cash. Validate multiple concurrent provider attempts against chapter 52 before enabling live payments.
3. Configure retention, notification delivery, backups and restore drills before onboarding real customers.
