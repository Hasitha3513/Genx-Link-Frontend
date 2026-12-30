import { Brand } from "./src/experience/Brand";
import React, { useState } from "react";
import { day, money } from "./engine.js";
import { Grid } from "./ui.jsx";
import { issue, settle } from "./billing.js";
export function Billing({ db, run }) {
  const [selected, set] = useState(""),
    docs = db.billing || [],
    doc = docs.find((x) => x.id === selected);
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
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          let id;
          if (
            run((d) => {
              id = issue(d, values);
            }, "Invoice issued")
          )
            set(id);
        }}
      >
        <div className="fields">
          {[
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
          ))}
        </div>
        <button className="gold">Generate invoice</button>
      </form>
      {docs.length > 0 && (
        <Grid
          heads={["Invoice", "Period", "Amount", "Status", "Details"]}
          rows={docs.map((x) => [
            x.id,
            x.start + " – " + x.end,
            money(x.amount),
            x.state,
            <button onClick={() => set(x.id)}>View invoice</button>,
          ])}
        />
      )}
      {doc && (
        <section className="invoice">
          <Brand size="small" />
          <small>SUBSCRIPTION INVOICE · DEMO</small>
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
          <div className="row">
            <button onClick={() => window.print()}>Print / Save PDF</button>
            {doc.state === "Issued" &&
              ["Paid", "Void"].map((s) => (
                <button
                  key={s}
                  onClick={() =>
                    run((d) => settle(d, doc.id, s), "Invoice updated")
                  }
                >
                  {s === "Paid" ? "Record demo payment" : "Void invoice"}
                </button>
              ))}
            <button onClick={() => set("")}>Close</button>
          </div>
        </section>
      )}
    </section>
  );
}
