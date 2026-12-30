import React, { useState } from "react";
import { branches, day, money, round } from "../engine.js";
import {
  access,
  addEntity,
  library,
  label,
  choices,
  records,
  save,
  decide,
  summaryCSV,
  draftSnapshot,
} from "./model.js";
import { requirements } from "./transactions.js";
import { trial } from "../controls.js";

function Table({ columns, rows }) {
  return (
    <div style={{ overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            {columns.split("|").map((x) => (
              <th key={x}>{x}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((x, j) => (
                <td key={j}>{x}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No records in this selection.</p>}
    </div>
  );
}
function Editor({ f, d, c, run, prev, done }) {
  const [data, set] = useState(prev?.data || {});
  const send = (submit) => {
    if (
      run(
        (db) => save(db, c, f.name, data, submit, prev?.id, prev?.version),
        submit ? "Submitted for independent review" : "Draft saved",
      )
    )
      done();
  };
  const plan =
    f.name === "Production batch" &&
    data.planned &&
    data.per_unit &&
    requirements(d, c.b, data);
  return (
    <section>
      <h2>{f.title}</h2>
      {f.rule ? (
        <>
          <p>{f.rule}</p>
          <details>
            <summary>Workflow steps · {f.id}</summary>
            <ol>
              {f.steps.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ol>
          </details>
          <p>
            Register only · approval records evidence. Use Transactions to post
            supported operations.
          </p>
        </>
      ) : (
        <p>
          A second manager must approve this transaction before it takes effect.
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(true);
        }}
      >
        <div className="fields">
          {f.fields.map(([k, t, required, ref]) => {
            const opts = choices(d, c, t, ref);
            const attr = {
              name: k,
              required: !!required,
              value: data[k] ?? "",
              onChange: (e) => set({ ...data, [k]: e.target.value }),
            };
            const numeric =
              t.startsWith("decimal") ||
              ["number", "whole", "units", "integer", "signed"].includes(t);
            return (
              <label key={k}>
                {label(k)}
                {required ? " *" : ""}
                {opts ? (
                  <select {...attr}>
                    <option value="">Select {label(ref || k)}</option>
                    {opts.map(([v, l]) => (
                      <option key={v} value={v}>
                        {l}
                      </option>
                    ))}
                  </select>
                ) : ["csv", "jsonb"].includes(t) ? (
                  <textarea
                    {...attr}
                    rows="4"
                    placeholder={t === "csv" ? "LINE1,150\nLINE2,-50" : "{}"}
                  />
                ) : (
                  <input
                    {...attr}
                    type={
                      numeric
                        ? "number"
                        : t === "timestamptz"
                          ? "datetime-local"
                          : ["month", "date", "time"].includes(t)
                            ? t
                            : "text"
                    }
                    step={numeric ? "any" : undefined}
                  />
                )}
                {ref && !opts.length && (
                  <small>Approve a {label(ref)} record here first.</small>
                )}
                {t === "csv" && (
                  <small>
                    One reference and signed amount per line, separated by a
                    comma.
                  </small>
                )}
              </label>
            );
          })}
        </div>
        {plan && (
          <p>
            Components required {plan.units} · Buy {plan.shortage} · Batch value{" "}
            {money(plan.value || 0)}
          </p>
        )}
        <div className="row">
          <button className="gold" type="submit">
            Submit for review
          </button>
          <button type="button" onClick={() => send(false)}>
            Save draft
          </button>
        </div>
      </form>
    </section>
  );
}
function Balances({ d, c }) {
  const b = c.b,
    view = (...modules) => access(d, c, { modules }),
    [month, set] = useState(day().slice(0, 7));
  const t = trial(d, b, month),
    local = (m) => d.reg[m].filter((x) => x.branch === b);
  return (
    <>
      {view(9) && (
        <section>
          <h2>Purchase reconciliation</h2>
          <Table
            columns="PO|Last GRN|Open packs|Unbilled|Variance|Payable"
            rows={local(9).map((x) => [
              x.v[0],
              x.grn,
              x.v[2] - x.v[3],
              money(x.accrued || 0),
              money(x.v[5]),
              money(x.dueBalance || 0),
            ])}
          />
          {local(9).map(
            (x) =>
              x.bills && (
                <details key={x.id}>
                  <summary>{x.v[0]} · Invoice history</summary>
                  <Table
                    columns="Bill|Receipt|Expected|Billed|Variance"
                    rows={x.bills.map((l) => [
                      l.id,
                      l.grn,
                      l.expected,
                      l.amount,
                      l.variance,
                    ])}
                  />
                </details>
              ),
          )}
        </section>
      )}
      {view(20) && (
        <section>
          <h2>Bank reconciliation</h2>
          <Table
            columns="Statement|Line|Amount|Unallocated|Matched references"
            rows={(d.statements || [])
              .filter((x) => x.branch === b)
              .flatMap((s) =>
                s.lines.map((l) => [
                  s.id,
                  l.id,
                  l.amount,
                  l.left,
                  l.matches.map((m) => m.ref + " · " + m.n).join(", "),
                ]),
              )}
          />
          <Table
            columns="Payment|Method|Net|Unallocated"
            rows={local(20)
              .filter((x) => x.v[5] === "Pending")
              .map((x) => [
                x.v[0],
                x.v[1],
                x.v[4],
                round(Math.abs(x.v[4]) - (x.allocated || 0)),
              ])}
          />
        </section>
      )}
      {view(8) && (
        <section>
          <h2>Goods in transit</h2>
          <Table
            columns="Reference|From|To|Sent|Received|Lost|In transit"
            rows={local(8).map((x) => [
              ...x.v.slice(0, 5),
              x.lost || 0,
              x.v[5],
            ])}
          />
        </section>
      )}
      {view(19) && (
        <section>
          <h2>Trial balance</h2>
          <input
            aria-label="Ledger month"
            type="month"
            value={month}
            onChange={(e) => set(e.target.value)}
          />
          <p>
            Debit {money(t.debit)} · Credit {money(t.credit)} · Difference{" "}
            {money(t.debit - t.credit)}
          </p>
          <Table
            columns="Account|Net debit|Net credit"
            rows={Object.entries(t.accounts).map(([k, v]) => [
              k,
              money(Math.max(v, 0)),
              money(Math.max(-v, 0)),
            ])}
          />
        </section>
      )}
      {view(21) && (
        <section>
          <h2>Payroll</h2>
          <p>Standard hourly rate · {money(d.payRate ?? 500)}</p>
          <Table
            columns="Employee or team|Period|Hours|Gross|Deductions|Net"
            rows={local(21).map((x) => x.v)}
          />
        </section>
      )}
      {(d.activity || [])
        .filter(
          (x) =>
            x.branch === b &&
            view(
              ...({
                route: [22, 7, 12],
                employee: [21, 3],
                slip: [21, 19],
                time: [21],
                batch: [18, 6, 7],
                milestone: [26, 12],
                asset: [23, 19],
                expense: [19, 20],
              }[x.type] || [19]),
            ),
        )
        .map((x) => (
          <section key={x.type + x.id}>
            <h2>
              {label(x.type)} · {x.id}
            </h2>
            {x.type === "route" && (
              <p>
                Stock difference {x.quantity - x.sold - x.returned - x.onboard}{" "}
                · Cash to deposit {money(x.collected - x.banked)}
              </p>
            )}
            <Details data={x} />
          </section>
        ))}
    </>
  );
}
function Details({ data }) {
  return (
    <div className="fields">
      {Object.entries(data).map(([k, v]) => (
        <div key={k}>
          <small>{label(k)}</small>
          <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
            {String(v)}
          </div>
        </div>
      ))}
    </div>
  );
}
function Desk({ d, c, run }) {
  const options = library.filter((f) => access(d, c, f));
  const rows = records(d, c);
  const [page, tab] = useState("New"),
    [query, search] = useState(""),
    [domain, group] = useState(options[0]?.domain),
    [name, select] = useState(""),
    [edit, setEdit] = useState(null),
    [filter, limit] = useState("All"),
    [open, show] = useState("");
  const matches = options.filter(
    (x) =>
      (!domain || x.domain === domain) &&
      [x.id, x.title, label(x.name), x.name]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const f = matches.find((x) => x.name === name) || matches[0];
  function reset() {
    tab("Queue");
    limit("All");
    setEdit(null);
    show("");
  }
  function download() {
    const url = URL.createObjectURL(
        new Blob([summaryCSV(d, c)], { type: "text/csv" }),
      ),
      a = document.createElement("a");
    a.href = url;
    a.download = c.entity + "-workflow-summary.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <section>
        <div className="row">
          {["New", "Queue", ...(c.entity === d.key ? ["Balances"] : [])].map(
            (t) => (
              <button
                key={t}
                className={page === t ? "gold" : ""}
                onClick={() => {
                  tab(t);
                  setEdit(null);
                }}
              >
                {t}
                {t === "Queue"
                  ? " · " + rows.filter((x) => x.status === "Submitted").length
                  : ""}
              </button>
            ),
          )}
        </div>
        {page === "New" && !edit && (
          <>
            <div className="fields">
              <label>
                Area
                <select
                  value={domain}
                  onChange={(e) => {
                    group(e.target.value);
                    search("");
                    select("");
                  }}
                >
                  <option value="">All areas</option>
                  {[...new Set(options.map((x) => x.domain))].map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <label>
                Find a workflow
                <input
                  type="search"
                  placeholder="Search names or standard IDs"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            </div>
            <label>
              Operation or register · {matches.length}
              <select
                style={{ width: "100%" }}
                value={f?.name || ""}
                onChange={(e) => select(e.target.value)}
              >
                {matches.map((x) => (
                  <option key={x.name} value={x.name}>
                    {x.command
                      ? x.title
                      : x.id + " · " + x.title + " / " + label(x.name)}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        {page === "Queue" && (
          <div className="row">
            <select
              aria-label="Filter by status"
              value={filter}
              onChange={(e) => limit(e.target.value)}
            >
              {["All", "Draft", "Submitted", "Returned", "Approved"].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
            <button onClick={download}>Export permitted summary</button>
            {access(d, c, { modules: [29] }, "Configure") && (
              <details>
                <summary>Draft recovery</summary>
                <p>
                  Keep one local copy of your evidence drafts in this company
                  and branch. Restore adds revisions to changed drafts only.
                </p>
                <button
                  onClick={() =>
                    run((db) => draftSnapshot(db, c), "Local snapshot saved")
                  }
                >
                  Snapshot my drafts
                </button>{" "}
                <button
                  onClick={() =>
                    run(
                      (db) => draftSnapshot(db, c, true),
                      "Draft revisions restored",
                    )
                  }
                >
                  Restore my drafts
                </button>
              </details>
            )}
          </div>
        )}
      </section>
      {page === "New" && f && access(d, c, f, "Create") && (
        <Editor
          key={f.name + edit?.id}
          {...{ d, c, f, run }}
          prev={edit}
          done={reset}
        />
      )}
      {page === "Balances" && <Balances d={d} c={c} />}
      {page === "Queue" && (
        <section>
          <h2>Review queue</h2>
          {rows
            .filter((x) => filter === "All" || x.status === filter)
            .map((x) => {
              const schema = options.find((y) => y.name === x.form);
              return (
                <article key={x.id}>
                  <button
                    style={{
                      width: "100%",
                      textAlign: "left",
                      margin: "6px 0",
                      overflowWrap: "anywhere",
                    }}
                    onClick={() => show(open === x.id ? "" : x.id)}
                  >
                    {label(x.form)} · {x.ref} · {x.status} · v{x.version}
                  </button>
                  {open === x.id && (
                    <>
                      <p>
                        {x.id} · {x.author} · {x.date}
                      </p>
                      <Details data={x.data} />
                      <details>
                        <summary>Revision history</summary>
                        {x.history.map((h, i) => (
                          <div key={i}>
                            <p>
                              {h.at} · {h.user} · {h.status} · {h.reason}
                            </p>
                            {h.data && <Details data={h.data} />}
                          </div>
                        ))}
                      </details>
                      {x.author === c.user &&
                        ["Draft", "Returned"].includes(x.status) && (
                          <button
                            onClick={() => {
                              setEdit(x);
                              group(schema.domain);
                              search("");
                              select(x.form);
                              tab("New");
                            }}
                          >
                            Edit revision
                          </button>
                        )}
                      {x.status === "Submitted" &&
                        x.author !== c.user &&
                        access(d, c, schema, "Review") && (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              const yes =
                                  e.nativeEvent.submitter.value === "yes",
                                reason = e.currentTarget.elements.reason.value;
                              if (
                                run(
                                  (db) =>
                                    decide(db, c, x.id, x.version, yes, reason),
                                  yes ? "Approved" : "Returned",
                                )
                              )
                                show("");
                            }}
                          >
                            <label>
                              Decision reason
                              <input name="reason" required />
                            </label>
                            <div className="row">
                              <button value="yes">Approve revision</button>
                              <button value="no">Return for correction</button>
                            </div>
                          </form>
                        )}
                    </>
                  )}
                </article>
              );
            })}
          {!rows.length && (
            <p>Your submitted work and drafts will appear here.</p>
          )}
        </section>
      )}
    </>
  );
}
export function Workflows({ db: d, root, scope, run }) {
  const outlets = branches(d).filter(
    (b) => scope === "All branches" || b === scope,
  );
  const [b, pick] = useState(outlets[0]),
    [entity, choose] = useState(d.key);
  const c = { b, entity, user: root.user, tenant: d.key };
  return (
    <>
      <section>
        <h1>ERP workflows</h1>
        <p>{d.name} · Local demonstration · Use synthetic data only</p>
        <div className="fields">
          <label>
            Register company
            <select value={entity} onChange={(e) => choose(e.target.value)}>
              {[d.key, ...(d.entities || [])].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Operating branch
            <select value={b} onChange={(e) => pick(e.target.value)}>
              {outlets.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        {entity === d.key && access(d, c, { modules: [1] }, "Configure") ? (
          <details>
            <summary>Add register company</summary>
            <p>
              Additional companies have separate evidence registers. Operational
              transactions use the primary company only.
            </p>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                const code = e.currentTarget.elements.code.value;
                if (run((db) => addEntity(db, c, code)))
                  e.currentTarget.reset();
              }}
            >
              <input
                name="code"
                required
                aria-label="New register code"
                placeholder="Company code"
              />
              <button>Add company register</button>
            </form>
          </details>
        ) : (
          entity !== d.key && (
            <p>
              Evidence registers only · operational balances belong to the
              primary company.
            </p>
          )
        )}
      </section>
      {b && <Desk key={JSON.stringify([b, entity])} d={d} c={c} run={run} />}
    </>
  );
}
