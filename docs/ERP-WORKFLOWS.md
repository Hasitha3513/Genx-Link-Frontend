# GenX Link ERP frontend review

Based on GenX Link 1e43b8e and [ERP-Standard ac9647f](https://github.com/Hasitha3513/ERP-Standard/tree/ac9647f08231cf42ae4b9b3428d97e8ea7e3ac98). The original 30 module numbers and catalogue are unchanged. The Mxx.yy identifiers on register forms belong to ERP-Standard.

## Try the workflow

1. Open **ERP workflows** as admin.LR in the sample ERP. The direct route is `?portal=workflows`. Use synthetic data only.
2. Choose Colombo, Transactions, Pay rate. Enter 675 and submit. The queue shows the pending revision. Its author cannot approve it.
3. Sign out. Select owner.LR and open ERP. Open **ERP workflows → Queue**, expand the request, enter a reason and approve. **Balances** shows the new rate. Returning a request instead lets the author edit it and submit a new revision.
4. For an evidence register choose Master-Data and Party. Approve a party before selecting it on linked forms. Linked values are filtered by company, outlet, approval and module access. Summary export excludes field values. Draft recovery preserves later submissions and approvals and restores changed evidence drafts as new revisions.

## What changes operational data

The Transactions area has 26 commands. These operate on the selected tenant's primary company. Each is simulated on submission and evaluated again inside a local commit after review. Existing module actions and review forms remain available.

| Flow | Path and verification |
| --- | --- |
| T01 | Procurement receives against a PO and records GRNI. A mismatched invoice leaves the accrual open. Match the accepted quantity, then approve Supplier payment. The test checks a 4,800 match less 3,000 paid. Billing uses the accumulated unmatched receipts on the PO and its latest GRN reference. |
| Treasury | Enter signed CSV lines without a header, for example `L1,-3000`. Opening plus movement must equal closing. Allocate bank line uses a positive magnitude, checks direction and bounds both sides. Each line/payment pair can be used once. The legacy direct match blocks reused and allocated lines. |
| T02 | Sales invoices freeze item cost. Use Credit & restock for a good unit against an unpaid balance. Cash refunds remain separate. The test at 600 per unit leaves receivables zero and net cost 1,800. |
| Retail | Save offline reserves stock on the same browser. Sync receipt posts locally. A manager can cancel with a reason. Change detection and shift guards protect retries. Coupons, rewards and suspended baskets require the normal checkout. |
| Distribution | Load reserves stock, delivery invoices accepted units, collection records cash in transit, deposit moves it to bank and unload releases remaining units. Route closure requires zero stock and cash differences. |
| T03 | Hire an existing branch member, approve time, run payroll, pay the employee and record clearance. Exit suspends the linked membership. Rates freeze on time approval. Team payroll remains available and rejects duplicates. |
| T04 | Production batch shows the component shortage and reconciles output plus scrap and entered cost. The fixture needs 8 more components and transfers 2,500 through WIP. This is a single-component model. |
| T05 | Site dispatch and Site receipt support different branches. Receive at the destination. A missing unit stays in transit until later receipt or approved loss. The original immediate branch move remains a separate operation. |
| T06 | Certify milestone records collectible and retained balances separately. A 100,000 milestone with 5,000 retention starts with 95,000 collectible. Release requires evidence. This model recognizes the service at certification. |
| Other | Budget approval controls expense settlement. Tax estimate uses an entered rate. Asset acquisition and straight-line depreciation track remaining book value. |
| Subscription | Plan changes preserve longer paid coverage and matching manager expiries. No automatic reactivation. |

## Coverage boundaries

- The 39 areas contain 256 workflow descriptions and 550 typed evidence forms. A synthetic test submits and independently approves a linked example for every form. These shared lifecycle checks do not certify the 768 domain acceptance cases. Most forms capture evidence only. Approval of those forms does not post operational changes, send notifications, run integrations or change identity policies.
- Manager access follows mapped module gates and action limits. Standard job-specific role assignments and all field-level policies are incomplete. The new queue requires separate accounts. Legacy managed tenants require separate reviewers for submitted requests. Unmanaged samples keep role simulation for compatibility. Enable separate accounts under module 4 settings. This switch is one-way in the demo.
- Additional company codes partition evidence registers under the existing tenant and share its managers and branch list. Ledger, stock and operational commands remain on the primary company. Draft snapshots stay in the same browser. No database provisioning, server authorization, off-device backup, full restore or cross-device synchronization is included.
- Only settings marked In use drive this demo. Other labels store preferences. Tax, payroll, statutory reporting, currency handling, multi-stage certification, supplier credit notes, detailed manufacturing variance, full integrations and industry-specific execution need further work. Production data and credentials must stay out of browser storage.
- Legacy records with no captured cost or receipts are not backfilled. Existing unmatched receipts already posted directly to payables do not generate a second liability on matching. Historical financial data needs reconciliation before any migration.

## Reproduce

Run `npm test`, `npm run typecheck`, `npm run build`, then `npm run test:ui`. Run `node tests/workflows-browser.cjs` and `node tests/review-browser.cjs` with Playwright Chromium or set CHROMIUM_PATH. The browser checks cover two viewport sizes. Rebuild the register catalogue with `python3 workflows/catalogue.py /path/to/ERP-Standard` using the pinned source revision above.
