import { useText } from "./src/experience/preferences";
import { decideOverride } from "./engine.js";
import { Tools } from "./extras.jsx";
import React, { useState as state } from "react";
import {
  Plus,
  ClipboardList,
  Printer,
  Layers,
  Check,
  Download,
  ArrowLeft,
  Settings2,
  Filter,
  ChartNoAxesCombined,
  BookOpen,
  X,
  ShieldCheck,
} from "lucide-react";
import { Grid } from "./ui.jsx";
import {
  code,
  day,
  money,
  number,
  policy,
  post,
  log,
  local,
  check,
  branches,
  active,
  privateAccess,
  uid,
  sum,
  add,
} from "./engine.js";
import { choices, execute } from "./actions.js";
import { report } from "./reports.js";
import { Invoice } from "./commerce.jsx";
import { Panel } from "./panels.jsx";
const split = (s) => s.split(", ");
const linked = {
  "Edit profile": 0,
  Subscription: 1,
  "Receive transfer": 1,
  "Match invoice": 1,
  "Record payment": 1,
  "Make offer": 1,
  "Reverse journal": 1,
  Reconcile: 1,
  "Record stop": 1,
  "Resolve case": 1,
  "Review suggestion": 1,
  "Propose change": 0,
};
const params = {
  "Reassign vehicle": "Vehicle ID",
  "Trading hours": "Hours",
  "Extend membership": "Expiry date",
  "Receive stock": "Quantity",
  Quarantine: "Quantity",
  "Release blocked": "Quantity",
  "Set buffer": "Quantity",
  "Receive goods": "Quantity",
  "Renew contract": "Expiry date",
  "Assign agent": "Agent",
  "Record attendance": "Hours",
  "Record leave": "Days",
  "Update meter": "Meter",
  "Renew licence": "Expiry date",
  "Renew insurance": "Expiry date",
  "Renew agreement": "Expiry date",
  "Set prices": "Retail, wholesale, cost",
};
const presets = {
  Direction: ["Add", "Remove"],
  Consent: ["Yes", "No"],
  Outcome: ["Delivered", "Failed"],
  Disposition: ["Restock", "Quarantine", "Warranty", "Credit & restock"],
  Condition: ["Good", "Damaged"],
  Decision: ["Accepted", "Rejected"],
  Effect: ["Allow", "Deny"],
  "Buy or sell": ["Buy", "Sell"],
  Model: ["B2B", "B2C", "D2C", "C2C", "C2B", "B2G", "G2C", "G2B"],
  Method: ["Cash", "Bank", "QR", "Card"],
  Role: [
    "Cashier",
    "Buyer",
    "Storekeeper",
    "Accountant",
    "Analyst",
    "Dispatcher",
    "Franchise",
  ],
  Dataset: ["Sales", "Stock", "Returns"],
  "Chart type": ["Bar", "Line", "Donut"],
  Format: ["CSV", "Print"],
  Severity: ["High", "Medium", "Low"],
  "Primary type": [
    "Retailer",
    "Manufacturer",
    "Wholesaler",
    "Distributor",
    "Service provider",
    "Government agency",
    "Individual",
  ],
  "Setting key": ["Discount ceiling"],
};
export function Workspace(props) {
  const t = useText();
  const { i, db, go, run, branch, manager, actor } = props,
    m = i + 1,
    [
      name,
      desc,
      features,
      screens,
      a,
      b,
      cols,
      filters,
      reports,
      settings,
      maker,
      review,
      rule,
      test,
    ] = catalog[i];
  const [tab, pick] = state("Register"),
    [role, choose] = state(maker),
    [selected, select] = state(""),
    [action, setAction] = state(""),
    [screen, see] = state(0),
    [pre, fill] = state({}),
    [draft, setDraft] = state(null),
    [focus, focusRow] = state("");
  const area = branch === "All branches" ? branches(db)[0] : branch,
    rows = local(db.reg[m], branch),
    items = local(
      db.items.filter((x) => x.i === i),
      branch,
    ),
    record = rows.find((x) => x.id === selected);
  const reviewer = role === review && manager && props.permission(m, "Review"),
    author = role === maker && props.permission(m, "Create");
  const next = (t) => {
    pick(t);
    select("");
    setAction("");
    setDraft(null);
    fill({});
    window.scrollTo(0, 0);
  };
  const edit = (idx, row, values = {}) => {
    next(idx ? "Form B" : "Form A");
    fill(values);
    setDraft(row || null);
  };
  const context = {
    ...props,
    m,
    rows,
    area,
    items,
    role,
    author,
    reviewer,
    edit,
    next,
    select,
  };
  const form = tab === "Form B" ? 1 : 0,
    [title, fields] = (form ? b : a).split(":"),
    keys = fields.split(",");
  const saveRequest = (e, stage) => {
    e.preventDefault();
    const data = Object.fromEntries(
      [...new FormData(e.currentTarget)].map(([k, v]) => [k, v.trim()]),
    );
    if (
      run(
        (d) => {
          const amount = Math.max(
            0,
            ...Object.entries(data)
              .filter(([key]) =>
                /amount|cost|price|total|credit|value|exposure|cash/i.test(key),
              )
              .map(([, v]) => Number(v) || 0),
            Number(data.Quantity || data["Pack quantity"] || 0) *
              Number(data["Unit price"] || data["Unit cost"] || 0),
          );
          check(
            author &&
              props.permission(m, "Create", amount, draft?.branch || area),
            "This request is outside your permission or amount limit",
          );
          check(Object.values(data).every(Boolean), "Complete all fields");
          check(
            !(data["End date"] < data["Start date"]) &&
              !(data["Expiry date"] < data["Start date"]),
            "End must follow start",
          );
          const x = {
            id: draft?.id || code(i) + "-" + uid(),
            i,
            branch: draft?.branch || area,
            date: day(),
            title,
            data,
            form,
            status: stage,
            by: maker,
            preparedBy: actor.id,
            amount,
            prior: draft
              ? [
                  ...(draft.prior || []),
                  {
                    revision: draft.revision,
                    data: draft.data,
                    actor: draft.preparedBy,
                    reason: draft.reason,
                  },
                ]
              : [],
            revision: (draft?.revision || 0) + 1,
          };
          if (stage === "Submitted") post(structuredClone(d), x);
          d.items = [x, ...d.items.filter((y) => y.id !== x.id)];
          log(d, role, stage, x.id, x.branch);
        },
        stage === "Submitted" ? "Submitted for " + review : "Draft saved",
      )
    )
      next("Review");
  };
  function decide(x, approve) {
    const reason = approve ? "" : window.prompt("Return reason")?.trim();
    if (!approve && !reason) return;
    run(
      (d) => {
        check(
          reviewer && x.status === "Submitted" && x.by !== review,
          "Independent review required",
        );
        const y = d.items.find((z) => z.id === x.id);
        check(
          y &&
            y.revision === x.revision &&
            y.status === "Submitted" &&
            props.permission(m, "Review", y.amount || 0, y.branch),
          "Recheck submitted revision and approval limit",
        );
        check(
          !(d.managed || d.independentReview) ||
            (y.preparedBy && y.preparedBy !== actor.id),
          "Sign in as a different manager to review this request",
        );
        y.reviewedBy = actor.id;
        y.form ??= +(y.title === b.split(":")[0]);
        if (approve && m === 30 && !y.form) return decideOverride(d, y, role);
        if (approve) post(d, y);
        y.status = approve ? "Approved" : "Returned";
        y.reason = reason;
        y.decided = role;
        log(d, role, y.status, x.id, x.branch);
      },
      (result) =>
        result === false
          ? "Returned · Outside company policy"
          : approve
            ? "Approved and recorded"
            : "Returned for correction",
    );
  }
  function invoke(v) {
    if (Object.hasOwn(linked, v)) {
      const idx = linked[v],
        key = (idx ? b : a).split(":")[1].split(",")[0];
      edit(
        idx,
        null,
        v === "Reconcile"
          ? { "Receipt ID": record.v[0] }
          : v === "Match invoice"
            ? { [key]: record.v[0], "GRN reference": record.grn || "" }
            : v === "Edit profile"
              ? { "Legal name": db.name, "Company code": db.key }
              : { [key]: record.v[0] },
      );
      return;
    }
    setAction(v);
  }
  const refOptions = {
    "Transfer ID": 8,
    "PO reference": 9,
    Invoice: 12,
    "Invoice ID": 12,
    "Receipt ID": 20,
    "Quote ID": 15,
    "Journal ID": 19,
    "Case ID": 26,
    Order: 22,
    "Work order": 18,
    Member: 3,
    Partner: 24,
    Asset: 23,
    Vehicle: 23,
    "Suggestion ID": 28,
    "Order ID": 11,
    "Customer ID": 16,
  };
  function input(k) {
    const opts =
      k === "Outcome" && m === 16
        ? ["Reminder", "Contacted", "Converted", "Closed"]
        : (k === "SKU" && m !== 6) ||
            (k === "SKU" && form) ||
            ["Output SKU", "Component"].includes(k)
          ? local(db.reg[6], area).map((r) => r.v[0])
          : k === "Branch" ||
              k === "Pickup branch" ||
              (k === "Scope" && m === 30)
            ? branches(db)
            : k === "Supplier"
              ? m === 15
                ? db.connections
                : local(db.reg[10], area)
                    .filter((r) => r.v[5] === "Active")
                    .map((r) => r.v[0])
              : k === "Channel"
                ? m === 14
                  ? ["B2C", "D2C"]
                  : m === 16
                    ? ["Service", "Email", "SMS"]
                    : ["POS", "B2C", "D2C", "B2B"]
                : k === "Module"
                  ? catalog.map((_, i) => String(i + 1))
                  : refOptions[k]
                    ? [
                        ...new Set(
                          local(db.reg[refOptions[k]], area).map((x) => x.v[0]),
                        ),
                      ]
                    : presets[k];
    const date = /date|expiry|valid until/i.test(k),
      numeric =
        /amount|quantity|price|hours|float|cost|threshold|points|rate|capacity|total|cash|meter|^fee$|allowance|deduction|^net|^returns|eligible sales|^limit|^exposure|^duration|usage cap|minimum spend|new value/i.test(
          k,
        );
    const value =
      pre[k] ??
      (k === "Company code" || k === "Tenant"
        ? db.key
        : k === "Shift ID"
          ? db.shifts[area]?.id
          : k === "Warehouse"
            ? area
            : date
              ? day()
              : undefined);
    return (
      <label key={k}>
        {k}
        {opts ? (
          <select required name={k} defaultValue={value || ""}>
            <option value="">
              {opts.length ? "Select…" : "Create linked record first"}
            </option>
            {opts.map((x) => (
              <option key={x} value={x}>
                {k === "Module" ? catalog[x - 1][0] : x}
              </option>
            ))}
          </select>
        ) : (
          <input
            required
            name={k}
            type={date ? "date" : numeric ? "number" : "text"}
            defaultValue={value ?? ""}
            min={
              numeric
                ? /^(Quantity|Pack quantity|Unit price|Unit cost|Amount|Points|Duration|Usage cap|Capacity|Price|Received quantity|Spend threshold)$/.test(
                    k,
                  )
                  ? 0.01
                  : 0
                : undefined
            }
            max={/rate/i.test(k) ? 100 : undefined}
            step={numeric ? "any" : undefined}
          />
        )}
      </label>
    );
  }
  const custom = (db.events || []).filter(
    (x) => x.title === "Custom field" && x.values[0] === m && x.branch === area,
  );
  const names = split(screens),
    pending = items.filter((x) => x.status === "Submitted").length;
  return (
    <>
      <div className="row spread">
        <button className="plain" onClick={() => go("Modules")}>
          <ArrowLeft />
          All modules
        </button>
        <small>
          {code(i)} · {branch}
        </small>
      </div>
      <div className="row spread">
        <h1>{name}</h1>
        <div className="row">
          {author && (
            <button className="gold" onClick={() => edit(0)}>
              <Plus />
              {a.split(":")[0]}
            </button>
          )}
        </div>
      </div>
      <div className="tabs">
        {[
          "Register",
          "Form A",
          "Form B",
          "Review",
          "Operations",
          "Reports",
          "Settings",
          "Access",
          "Specification",
        ].map((k) => (
          <button
            key={k}
            className={tab === k ? "dark" : ""}
            onClick={() => next(k)}
          >
            {t(k)}
            {k === "Review" && pending > 0 && <span>{pending}</span>}
          </button>
        ))}
      </div>
      <div className="row spread">
        <label>
          Simulated role{" "}
          <select
            aria-label="Simulated role"
            value={role}
            onChange={(e) => {
              choose(e.target.value);
              setAction("");
            }}
          >
            {[maker, ...(manager ? [review] : []), "Observer"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <small>
          {area} · {rows.length} records · {pending} pending
        </small>
      </div>
      {tab === "Register" && (
        <>
          <section>
            <div className="row shortcuts">
              {names.map((n, j) => (
                <button
                  className={screen === j ? "dark" : ""}
                  key={n}
                  onClick={() => {
                    see(j);
                    select("");
                  }}
                >
                  {n}
                </button>
              ))}
            </div>
            <Panel key={screen} {...context} screen={screen} />
          </section>
          {record && (
            <section className="detail">
              <div className="row spread">
                <h2>
                  {record.v[0]} · {record.id}
                </h2>
                <button
                  aria-label="Close"
                  onClick={() => {
                    select("");
                    setAction("");
                  }}
                >
                  <X />
                </button>
              </div>
              <div className="facts">
                {[
                  ...cols.split(",").map((c, i) => [c, record.v[i]]),
                  ...Object.entries(record).filter(
                    ([k, v]) =>
                      !["v", "id"].includes(k) && typeof v !== "object",
                  ),
                ].map(([k, v], idx) => (
                  <div key={idx}>
                    <small>{k}</small>
                    <strong>{String(v)}</strong>
                  </div>
                ))}
              </div>
              {record.lines && (
                <Grid
                  heads={["SKU", "Quantity", "Price"]}
                  rows={record.lines.map((l) => [l.sku, l.q, l.price])}
                />
              )}
              {choices(m, record, db).length > 0 && !reviewer && (
                <p>Switch to {review} to manage this record.</p>
              )}
              {reviewer && (
                <div className="row">
                  {choices(m, record, db).map((v) => (
                    <button key={v} onClick={() => invoke(v)}>
                      {v}
                    </button>
                  ))}
                </div>
              )}
              {action && reviewer && (
                <form
                  key={action}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const v = new FormData(e.currentTarget).get("value");
                    if (
                      run(
                        (d) => execute(d, m, record.id, action, v),
                        action + " saved",
                      )
                    )
                      setAction("");
                  }}
                >
                  <p>
                    Confirm {action} · {record.v[0]}
                  </p>
                  {params[action] && (
                    <label>
                      {params[action]}
                      <input
                        name="value"
                        required
                        type={params[action].includes("date") ? "date" : "text"}
                        defaultValue={
                          action === "Receive goods"
                            ? record.v[2] - record.v[3]
                            : action === "Set prices"
                              ? [record.v[4], record.trade, record.cost].join(
                                  ",",
                                )
                              : ""
                        }
                      />
                    </label>
                  )}
                  <div className="row">
                    <button className="gold">Confirm</button>
                    <button type="button" onClick={() => setAction("")}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}
          <section>
            <div className="row spread">
              <h2>{name} · Register</h2>
              <button onClick={() => next("Review")}>Review queue</button>
            </div>
            <Grid
              tools
              allow={role !== "Observer" && props.permission(m, "Export")}
              onExport={() =>
                run(
                  (d) =>
                    log(
                      d,
                      role,
                      "Export register",
                      name,
                      branch === "All branches" ? "*" : branch,
                    ),
                  "Export recorded",
                )
              }
              name={name}
              heads={[...cols.split(","), "Details"]}
              rows={rows.map((r) => [
                ...r.v,
                <button
                  onClick={() => {
                    select(r.id);
                    setAction("");
                    window.scrollTo(0, 0);
                  }}
                >
                  Open
                </button>,
              ])}
              open={(idx) => {
                select(rows[idx].id);
                setAction("");
                window.scrollTo(0, 0);
              }}
            />
          </section>
        </>
      )}
      {tab.startsWith("Form") && (
        <section>
          <h2>{title}</h2>
          <p>
            {maker} prepares · {review} decides · {draft?.branch || area}
          </p>
          <form
            key={tab + (draft?.id || "")}
            onSubmit={(e) =>
              saveRequest(
                e,
                e.nativeEvent.submitter?.value === "draft"
                  ? "Draft"
                  : "Submitted",
              )
            }
          >
            <div className="fields">
              {keys.map(input)}
              {custom.map((e) => (
                <label key={e.id}>
                  {e.values[1]}
                  <input
                    name={"Extra " + e.values[1]}
                    type={e.values[2].toLowerCase()}
                    defaultValue={pre["Extra " + e.values[1]] || ""}
                  />
                </label>
              ))}
            </div>
            <div className="row">
              <button disabled={!author} className="gold">
                Submit for review
              </button>
              <button disabled={!author} value="draft">
                Save draft
              </button>
              <button type="button" onClick={() => next("Register")}>
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}
      {tab === "Review" && (
        <section>
          <h2>Review queue</h2>
          <p>
            {maker} submits · {review} approves or returns.{" "}
            {db.managed || db.independentReview
              ? "A different signed-in manager must decide."
              : "Sample role simulation is on."}
          </p>
          <Grid
            tools
            name="Requests"
            heads={["Reference", "Request", "Branch", "Status", "Review"]}
            rows={items.map((x) => [
              x.id,
              x.title,
              x.branch,
              x.status,
              <div className="row">
                <button onClick={() => focusRow(x.id)}>Details</button>
                {reviewer && x.status === "Submitted" && (
                  <>
                    <button className="dark" onClick={() => decide(x, true)}>
                      Approve
                    </button>
                    <button onClick={() => decide(x, false)}>Return</button>
                  </>
                )}
                {author && ["Returned", "Draft"].includes(x.status) && (
                  <button onClick={() => edit(x.form, x, x.data)}>Edit</button>
                )}
              </div>,
            ])}
          />
          {items
            .filter((x) => x.id === focus)
            .map((x) => (
              <Grid
                key={x.id}
                heads={["Field", "Value"]}
                rows={Object.entries(
                  x.reason ? { ...x.data, "Return reason": x.reason } : x.data,
                )}
              />
            ))}
        </section>
      )}
      {tab === "Operations" && <Tools {...context} />}
      {tab === "Reports" && <Reports {...context} />}
      {tab === "Settings" && <Settings {...context} />}
      {tab === "Access" && (
        <section>
          <h2>Role permissions</h2>
          <Grid
            heads={["Role", "Submit", "Decide", "Settings"]}
            rows={[
              [maker, "Yes", "No", "Read"],
              [review, "No", "Yes", "Edit"],
              ["Observer", "No", "No", "Read"],
            ]}
          />
          <h2>Attribute conditions</h2>
          <p>{rule}</p>
          <p>
            Simulation for local review. Role switching and filters provide no
            server-side protection.
          </p>
        </section>
      )}
      {tab === "Specification" && (
        <section>
          <h2>{desc}</h2>
          <p>{screens}</p>
          <ul>
            {split(features).map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <h2>Acceptance scenario</h2>
          <p>{test}</p>
        </section>
      )}
    </>
  );
}
function Settings({ db, m, i, run, reviewer, role, manager, permission }) {
  reviewer = reviewer && permission(m, "Configure");
  const config = split(catalog[i][9]),
    defaults = {
      "Discount ceiling": "5",
      MOQ: "10",
      "pack size": "1",
      "Earn ratio": "100",
      "hold duration": "15",
      "Stock display": "Status",
      "shipping fee": "0",
      "access duration": "30",
      "Spend thresholds": "1000000",
      "receipt footer": "Thank you",
      "payment terms": "14",
      "Return window": "36500",
      "offline allocation": "100",
      "Default period": "30",
      "export limits": "100000",
      "posting limits": "Inherited",
      "refund cap": "Inherited",
      "approval ceiling": "Inherited",
    };
  const history = db.history.filter((x) => x.i === i);
  return (
    <section>
      <h2>Module settings</h2>
      {m === 4 && (
        <p>
          {db.managed || db.independentReview
            ? "Separate signed-in reviewers required"
            : "Sample mode allows simulated reviewer roles."}{" "}
          {!db.managed && !db.independentReview && (
            <button
              disabled={!reviewer}
              onClick={() =>
                run((d) => {
                  d.independentReview = true;
                  log(d, role, "Require separate reviewers", d.key);
                }, "Independent reviews enabled")
              }
            >
              Require separate accounts
            </button>
          )}
        </p>
      )}
      <p>
        {catalog[i][11]} can change the local configuration. Values marked “In
        use” drive this demo. Other fields record policy preferences.
      </p>
      <form
        key={history.length}
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(new FormData(e.currentTarget));
          run((d) => {
            check(reviewer, "Reviewer required");
            for (const [k, v] of Object.entries(data))
              if (
                defaults[k] &&
                !(defaults[k] === "Inherited" && v === "Inherited") &&
                !["Stock display", "receipt footer"].includes(k)
              )
                check(
                  Number.isFinite(+v) &&
                    +v >= 0 &&
                    (![
                      "MOQ",
                      "pack size",
                      "Earn ratio",
                      "hold duration",
                    ].includes(k) ||
                      +v > 0) &&
                    (k !== "Discount ceiling" || +v <= 100),
                  "Check " + k,
                );
            for (const k of [
              "payment terms",
              "Return window",
              "offline allocation",
              "Default period",
              "export limits",
            ])
              if (k in data)
                check(
                  Number.isInteger(+data[k]) && +data[k] <= 100000,
                  "Use whole units up to 100000",
                );
            d.history.unshift({
              date: day(),
              i,
              id: uid(),
              old: d.settings[i] || {},
              data,
              role,
            });
            d.settings[i] = data;
            log(d, role, "Settings change", code(i));
          }, "Settings updated");
        }}
      >
        <div className="fields">
          {config.map((k) => (
            <label key={k}>
              {k}
              {defaults[k] && <small>In use</small>}
              {k === "Stock display" ? (
                <select
                  disabled={!reviewer}
                  name={k}
                  defaultValue={policy(db, m, k, "Status")}
                >
                  <option>Status</option>
                  <option>Quantity</option>
                </select>
              ) : (
                <input
                  required
                  readOnly={!reviewer}
                  name={k}
                  defaultValue={policy(db, m, k, defaults[k] || "Inherited")}
                />
              )}
            </label>
          ))}
        </div>
        <button disabled={!reviewer} className="gold">
          Save preferences
        </button>
      </form>
      {history.length > 0 && (
        <Grid
          heads={["Revision", "Date", "Reviewer", "Actions"]}
          rows={history.map((x) => [
            x.id,
            x.date,
            x.role,
            <button
              disabled={!reviewer}
              onClick={() =>
                run((d) => {
                  d.history.unshift({
                    date: day(),
                    id: uid(),
                    i,
                    old: d.settings[i],
                    data: x.old,
                    role,
                  });
                  d.settings[i] = x.old;
                  log(d, role, "Rollback", x.id);
                }, "Previous settings restored")
              }
            >
              Restore previous
            </button>,
          ])}
        />
      )}
    </section>
  );
}
function Reports({ db, branch, m, i, permission, role, run }) {
  const manager = permission(m, "Export");
  const [j, pick] = state(0),
    [from, start] = state(day(-number(db, 27, "Default period", 30))),
    [to, end] = state(day()),
    labels = split(catalog[i][8]),
    values = report(db, m, j, branch, from, to),
    high = Math.max(1, ...values.map((x) => Math.abs(+x[1]) || 0));
  const unit = units[i].split("|")[j];
  return (
    <section>
      <h2>{labels[j]}</h2>
      <div className="row">
        {labels.map((x, k) => (
          <button
            key={k}
            className={k === j ? "dark" : ""}
            onClick={() => pick(k)}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="row toolbar">
        <label>
          From{" "}
          <input
            type="date"
            value={from}
            onChange={(e) => start(e.target.value)}
          />
        </label>
        <label>
          To{" "}
          <input type="date" value={to} onChange={(e) => end(e.target.value)} />
        </label>
        {manager && role !== "Observer" && (
          <button onClick={() => window.print()}>
            <Printer /> Print
          </button>
        )}
      </div>
      <p>
        {branch} · {unit} · Filtered by record date · Local demo
      </p>
      {from > to ? (
        <p role="alert">Choose an end date after the start.</p>
      ) : (
        <>
          {values.slice(0, 10).map(([label, v], k) => (
            <div className="hbar" key={k}>
              <span>{label}</span>
              <div>
                <i
                  style={{
                    width: (Math.abs(+v || 0) * 100) / high + "%",
                    background: +v < 0 ? "#ce5e3a" : undefined,
                  }}
                />
              </div>
              <b>{v?.toLocaleString("en-US")}</b>
            </div>
          ))}
          <Grid
            tools
            allow={
              manager &&
              role !== "Observer" &&
              values.length <= number(db, 27, "export limits", 100000)
            }
            onExport={() =>
              run(
                (d) =>
                  log(
                    d,
                    role,
                    "Export report",
                    labels[j],
                    branch === "All branches" ? "*" : branch,
                  ),
                "Export recorded",
              )
            }
            name={labels[j]}
            heads={["Group / reference", unit]}
            rows={values}
          />
        </>
      )}
    </section>
  );
}
const units = [
  "Companies by date|Active members|Events by action",
  "Net sales · LKR|Unpaired registers|Closed outlets",
  "Inactive members|Denied attempts|Memberships by expiry",
  "Rules|Conflicting rules|Role entries",
  "Channels|Rejections|Pending entries",
  "Missing codes|Scheduled changes|Unpublished items",
  "Units|Variance · LKR|Days at 7-day rate",
  "Received units|Received %|Days in transit",
  "Difference · LKR|Days to receipt|Open amount · LKR",
  "Received %|Contracts due|Bill difference · LKR",
  "Gross margin · LKR|Packs reserved|Exposure · LKR",
  "Net sales · LKR|Due · LKR|Cancelled sales",
  "Units per hour|Variance · LKR|Voids",
  "Conversion %|Expired holds|Delivery against target",
  "Quoted difference · LKR|Received units|Accepted orders",
  "Repeat orders|Converted to buyer %|Overdue contacts",
  "Available points|Referral events|Redeemed / earned %",
  "Input less output|Estimated cost · LKR|Input units",
  "Debit less credit|Income less costs|Account balance|Net cash flow",
  "Pending · LKR|Fees · LKR|Waiting days",
  "Missing hours|Overtime · LKR|Pay · LKR",
  "On time / visited %|LKR per drop|Pending cash · LKR",
  "LKR per km|Renewals due|Hours in workshop",
  "Royalties · LKR|Shared sales · LKR|Agreements due",
  "Sales lift vs prior period %|Coupon uses|Promo margin · LKR",
  "Claimed units / sold %|Warranty amounts|Open cases",
  "Net sales · LKR|Days at 7-day rate|Recorded margin · LKR",
  "Answers by decision|Old sources|Reviews",
  "Access denials|Support grants|Activity count",
  "Conflicts|Pending overrides|Rollbacks",
];
