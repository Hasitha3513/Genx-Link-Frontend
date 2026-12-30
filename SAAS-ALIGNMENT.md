# GenX Link · SaaS frontend

Reference [SAAS-Standards revision 9](https://github.com/Hasitha3513/SAAS-Standards/tree/60d5cc9adcc272cd8d5c901618c2b5e7f8eed0ff/GenX-SaaS-Architecture/Saas).

Open `/?portal=companies` in the built demo. The seeded platform accounts can filter companies and select a business name to manage it. KPIs count the search and sector scope before the selected status filter. Renewals due within 30 days include suspended accounts.

| Chapters | Frontend behavior | Scope |
|---|---|---|
| 03, 12, 41, 45 | Company greeting by suffix, directory filters, active sample operator check on each mutation | A greeting identifies a company only. The demo does not verify a real staff identity |
| 18, 22, 42 | Calendar month, full seats, additional seat days, recurring extras, next month forecast, frozen terms, zero statement | Manual seat inputs with one addition cohort and one LKR rate per company. Round that line once to the nearest cent, half up |
| 20, 42 | Adjacent paid coverage extends the subscription. Gaps wait until covered or the service starts and data reloads | Only managers with a matching previous expiry follow an extension. An explicit false followSubscription flag opts out. Holds and independent end dates remain unchanged |
| 47, 52 | Partial receipts, invoice timeout, reference deduplication, outstanding and available balances | Single pending attempt per invoice. Resolve with simulated success or failure. Block new debits during uncertainty. Hold independently verified bank deposits for reconciliation and retain excess for review |
| 53 | Run npm ci, npm run typecheck, npm test, npm run build and npm run test:ui | The UI suite reads the generated dist files |

## Reproduce the payment scenario

Choose Monthly seats and add-ons. Enter February 2028, ten seats at LKR 1,000, two additions for 15 days and LKR 1,500 recurring extras. The subtotal is LKR 12,534.48 and the next full month is LKR 13,500. Record a timeout for LKR 100, reload and open the document. Confirm the receipt once. The open balance becomes LKR 12,434.48. Record demo payment settles the remainder only.

## Remaining service work

Data stays in the existing browser store. The sample operator accounts are not production access controls. A live implementation requires independent provider roles, tenant routing, approved rates, billing groups, metering, tax policies, transactional posting, provider evidence and bank reconciliation including simultaneous in-flight receipts. The demo neither sends money nor qualifies a production release.
