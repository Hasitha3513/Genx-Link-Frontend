import { Brand } from "./src/experience/Brand";
import React, { useState } from "react";
import { day, money } from "./engine.js";
import { Grid } from "./ui.jsx";
import {
  issue,
  settle,
  balance,
  payment,
  monthly,
  recordBank,
} from "./billing.js";
export function Billing({ db, run }) {
  const [selected, set] = useState(""),
    docs = db.billing || [],
    doc = docs.find((x) => x.id === selected);
  const [mode, choose] = useState("fixed"),
    [preview, show] = useState(null);
  const totals = docs.map(balance);
  const sum = (k) => money(totals.reduce((n, b) => n + b[k], 0) / 100);
  const update = (e) => {
    try {
      show(monthly(Object.fromEntries(new FormData(e.currentTarget))));
    } catch {
      show(null);
    }
  };
  return (
    <section>
      <div className="row spread">
        <h2>Subscription billing</h2>
        <small>
          {db.key} · {db.reg[1][0].v[3]}
        </small>
      </div>
      <p>
        Issue a local demo invoice for {db.name}. Payment status is simulated
        independently of retail sales.
      </p>
      <div className="kpis">
        {[
          ["Outstanding", "open"],
          ["Overdue", "overdue"],
          ["Available to collect", "available"],
          ["Applied", "paid"],
          ["Held deposits", "held"],
          ["Excess for review", "credit"],
        ].map(([label, k]) => (
          <section key={k}>
            <small>{label}</small>
            <h3>{sum(k)}</h3>
          </section>
        ))}
      </div>
      <label>
        Billing method
        <select
          value={mode}
          onChange={(e) => {
            choose(e.target.value);
            show(null);
          }}
        >
          <option value="fixed">Fixed coverage</option>
          <option value="monthly">Monthly seats and add-ons</option>
        </select>
      </label>
      <form
        key={mode}
        onInput={mode === "monthly" ? update : undefined}
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          let id;
          if (
            run((d) => {
              id = issue(d, values);
            }, "Billing document issued")
          )
            set(id);
        }}
      >
        <div className="fields">
          {mode === "monthly" ? (
            <>
              <label>
                Billing month
                <input
                  name="month"
                  type="month"
                  required
                  defaultValue={day().slice(0, 7)}
                />
              </label>
              <label>
                Due date
                <input
                  name="due"
                  type="date"
                  required
                  min={day()}
                  defaultValue={day(7)}
                />
              </label>
              {[
                ["seats", "Full-month seats", 0],
                ["rate", "Price per seat · LKR", ""],
                ["extra", "Additional seats", 0],
                ["days", "Active days per additional seat", 0],
                ["addon", "Recurring add-ons · LKR", 0],
              ].map(([k, l, v]) => (
                <label key={k}>
                  {l}
                  <input
                    name={k}
                    type="number"
                    min={k === "rate" ? 0.01 : 0}
                    step={["rate", "addon"].includes(k) ? 0.01 : 1}
                    required
                    defaultValue={v}
                  />
                </label>
              ))}
            </>
          ) : (
            [
              ["start", "Period start", day()],
              ["end", "Period end", day(29)],
              ["due", "Due date", day(7)],
              ["amount", "Plan fee · LKR", ""],
            ].map(([k, label, v]) => (
              <label key={k}>
                {label}
                <input
                  required
                  name={k}
                  defaultValue={v}
                  type={k === "amount" ? "number" : "date"}
                  min={k === "amount" ? "0.01" : undefined}
                  step={k === "amount" ? "0.01" : undefined}
                />
              </label>
            ))
          )}
        </div>
        {mode === "monthly" && (
          <p aria-live="polite">
            {preview ? (
              <>
                Subtotal <strong>{money(preview.amount)}</strong> · Prorated{" "}
                {money(preview.terms.prorated / 100)} · Next full month{" "}
                {money(preview.terms.forecast / 100)} assuming all seats
                continue. Before tax.
              </>
            ) : (
              "Enter seat counts and rate to preview a calendar month."
            )}
          </p>
        )}
        <button className="gold">
          {mode === "monthly" && preview?.amount === 0
            ? "Generate zero statement"
            : "Generate invoice"}
        </button>
      </form>
      {docs.length > 0 && (
        <Grid
          heads={["Invoice", "Period", "Amount", "Open", "Status", "Details"]}
          rows={docs.map((x) => [
            x.id,
            x.start + " – " + x.end,
            money(x.amount),
            money(balance(x).open / 100),
            balance(x).credit
              ? "Credit review"
              : x.pending
                ? "Reconciliation"
                : balance(x).overdue
                  ? "Overdue"
                  : x.state === "Issued" && balance(x).paid
                    ? "Partial"
                    : x.state,
            <button onClick={() => set(x.id)}>View invoice</button>,
          ])}
        />
      )}
      {doc && (
        <section className="invoice">
          <Brand size="small" />
          <small>
            {doc.state === "Statement"
              ? "ZERO STATEMENT"
              : "SUBSCRIPTION INVOICE"}{" "}
            · DEMO
          </small>
          <h2>{doc.id}</h2>
          <p>
            {doc.company} · {doc.registration} {doc.contact}
          </p>
          <p>
            Issued {doc.date} · Due {doc.due}
          </p>
          <Grid
            heads={["Plan", "From", "To", "Fee"]}
            rows={[[doc.plan, doc.start, doc.end, money(doc.amount)]]}
          />
          <h2>
            {doc.state} · {money(doc.amount)}
          </h2>
          {doc.terms && (
            <p>
              {doc.terms.seats} full seats · {doc.terms.extra} additions for{" "}
              {doc.terms.days}/{doc.terms.count} days ·{" "}
              {money(doc.terms.unit / 100)} per seat · Add-ons{" "}
              {money(doc.terms.fixed / 100)}
            </p>
          )}
          {doc.receipts?.length > 0 && (
            <Grid
              heads={["Receipt", "Date", "Amount"]}
              rows={doc.receipts.map((r) => [
                r.ref,
                r.date,
                money(r.amount / 100),
              ])}
            />
          )}
          {doc.bankEvidence?.length > 0 && (
            <>
              <h3>Bank reconciliation</h3>
              <Grid
                heads={["Reference", "Deposit", "Applied", "Excess"]}
                rows={doc.bankEvidence.map((b) => [
                  b.ref,
                  money(b.amount / 100),
                  b.applied === undefined ? "Held" : money(b.applied / 100),
                  b.applied === undefined
                    ? "Pending"
                    : money((b.amount - b.applied) / 100),
                ])}
              />
              {!!balance(doc).credit && (
                <p role="status">
                  Review {money(balance(doc).credit / 100)} of excess funds. No
                  refund has been issued.
                </p>
              )}
            </>
          )}
          {["Issued", "Paid"].includes(doc.state) && (
            <details key={doc.id}>
              <summary>Record verified bank deposit</summary>
              <p>
                For cash already received. A pending debit keeps the deposit on
                hold. This demo does not charge or refund the customer.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  if (
                    run(
                      (d) =>
                        recordBank(
                          d,
                          doc.id,
                          f.get("bankRef"),
                          f.get("bankAmount"),
                        ),
                      "Deposit recorded",
                    )
                  )
                    e.currentTarget.reset();
                }}
              >
                <div className="fields">
                  <label>
                    Bank reference
                    <input name="bankRef" required maxLength={64} />
                  </label>
                  <label>
                    Deposit · LKR
                    <input
                      name="bankAmount"
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                    />
                  </label>
                </div>
                <button>Save deposit</button>
              </form>
            </details>
          )}
          {doc.state === "Issued" && (
            <section key={doc.id + balance(doc).open}>
              <h3>Open balance · {money(balance(doc).open / 100)}</h3>
              {doc.pending ? (
                <>
                  <p role="alert">
                    Outcome unknown · {doc.pending.ref} ·{" "}
                    {money(doc.pending.amount / 100)}. Further collection is
                    blocked until reconciled.
                  </p>
                  {["Confirm", "Fail"].map((action) => (
                    <button
                      key={action}
                      onClick={() =>
                        run(
                          (d) => payment(d, doc.id, action, doc.pending.ref),
                          "Reconciliation recorded",
                        )
                      }
                    >
                      {action === "Confirm"
                        ? "Confirm receipt"
                        : "Confirm failure"}
                    </button>
                  ))}
                </>
              ) : (
                <>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      const action =
                        e.nativeEvent.submitter?.value || "Receive";
                      run(
                        (d) =>
                          payment(
                            d,
                            doc.id,
                            action,
                            f.get("reference"),
                            f.get("partial"),
                          ),
                        "Payment status recorded",
                      );
                    }}
                  >
                    <div className="fields">
                      <label>
                        Receipt reference
                        <input name="reference" maxLength={64} required />
                      </label>
                      <label>
                        Payment · LKR
                        <input
                          type="number"
                          name="partial"
                          required
                          min="0.01"
                          max={balance(doc).open / 100}
                          step="0.01"
                          defaultValue={balance(doc).open / 100}
                        />
                      </label>
                    </div>
                    <button value="Receive">Apply receipt</button>
                    <button value="Unknown">Simulate timeout</button>
                  </form>
                  <button
                    onClick={() =>
                      run((d) => settle(d, doc.id, "Paid"), "Invoice updated")
                    }
                  >
                    Record demo payment
                  </button>
                  {!balance(doc).paid && (
                    <button
                      onClick={() =>
                        run((d) => settle(d, doc.id, "Void"), "Invoice updated")
                      }
                    >
                      Void invoice
                    </button>
                  )}
                </>
              )}
            </section>
          )}
          <div className="row">
            <button onClick={() => window.print()}>Print / Save PDF</button>
            <button onClick={() => set("")}>Close</button>
          </div>
        </section>
      )}
    </section>
  );
}
