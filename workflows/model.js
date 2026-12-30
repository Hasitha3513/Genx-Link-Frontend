import catalogue from "./catalogue.json";
import { branches, check, day, log, uid, round } from "../engine.js";
import { actorFor, managerRole, permits } from "../src/identity/login.ts";
import { forms, execute, list } from "./transactions.js";
import { cash, key } from "../controls.js";
const gates = [
  0, 1, 3, 6, 4, 29, 16, 1, 19, 19, 20, 19, 23, 19, 21, 21, 21, 16, 12, 13, 14,
  9, 7, 8, 22, 23, 18, 18, 19, 26, 9, 29, 27, 29, 6, 7, 23, 16, 19, 27,
];
export const library = [
  ...forms.map((f) => ({
    ...f,
    domain: "Transactions",
    id: f.name,
    title: f.name,
    command: true,
  })),
  ...catalogue.flatMap((w) =>
    w.forms.map((f) => ({
      ...f,
      id: w.id,
      domain: w.domain,
      title: w.title,
      steps: w.steps,
      rule: w.rule,
      modules: [gates[+w.id.slice(1, 3)]],
    })),
  ),
];
const lookup = new Map(library.map((x) => [x.name, x]));
export function access(d, ctx, f, act = "View", value = 0) {
  const a = actorFor(d, ctx.user);
  return !!(
    f &&
    ctx.tenant === d.key &&
    managerRole(a) &&
    branches(d).includes(ctx.b) &&
    (ctx.entity === d.key ||
      (!f.command && d.entities?.includes(ctx.entity))) &&
    f.modules.every(
      (m) =>
        permits(d, a, m, "View", ctx.b, true) &&
        permits(d, a, m, act, ctx.b, true, value),
    )
  );
}
export function addEntity(d, ctx, code) {
  code = key(code);
  check(
    ctx.entity === d.key &&
      access(d, ctx, { modules: [1] }, "Configure") &&
      /^[A-Z][A-Z0-9_-]{1,17}$/.test(code) &&
      code !== d.key &&
      !d.entities?.includes(code),
    "Check company code and configuration rights",
  );
  (d.entities ??= []).push(code);
  log(d, ctx.user, "Added register company", code, ctx.b);
}
export const records = (d, c) =>
  (d.work || []).filter(
    (x) =>
      x.entity === c.entity &&
      x.branch === c.b &&
      access(d, c, lookup.get(x.form)),
  );
export const label = (x) =>
  x.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase());
export function choices(d, c, type, ref) {
  const b = c.b;
  if (ref)
    return (d.work || [])
      .filter(
        (x) =>
          x.form === ref &&
          x.status === "Approved" &&
          x.entity === c.entity &&
          x.branch === b &&
          access(d, c, lookup.get(ref)),
      )
      .map((x) => [x.id, x.ref + " · " + x.id]);
  let a;
  switch (type) {
    case "outlet":
      a = branches(d).filter(
        (x) => x !== b && access(d, { ...c, b: x }, { modules: [7, 8] }),
      );
      break;
    case "shipment":
      a = d.reg[8]
        .filter((x) => x.site && x.v[2] === b && x.v[5] > 0)
        .map((x) => x.v[0]);
      break;
    case "member":
      a = d.reg[3]
        .filter((x) => x.v[1] === b && x.v[5] === "Active")
        .map((x) => x.v[0]);
      break;
    case "boolean":
      a = ["Yes", "No"];
      break;
    case "sku":
    case "vehicle":
    case "payable":
    case "transfer":
    case "invoice":
      a = d.reg[
        { sku: 6, vehicle: 23, payable: 9, transfer: 8, invoice: 12 }[type]
      ]
        .filter(
          (x) =>
            x.branch === b &&
            (type !== "payable" || x.dueBalance > 0) &&
            (type !== "transfer" || x.v[5] > 0) &&
            (type !== "invoice" || (x.route && x.v[4] > 0)),
        )
        .map((x) => x.v[0]);
      break;
    case "route":
    case "milestone":
    case "employee":
    case "timesheet":
    case "slip":
    case "budget":
    case "asset":
      a = list(d, b, type === "timesheet" ? "time" : type)
        .filter((x) => !x.closed)
        .map((x) => x.id);
      break;
    default:
      return null;
  }
  return a.map((x) => [x, x]);
}
function validate(d, c, f, data, except) {
  const v = {};
  for (const [k, t, required, ref] of f.fields) {
    const raw = String(data[k] ?? "").trim();
    check(!required || raw, "Complete " + label(k));
    if (!raw) continue;
    const opts = choices(d, c, t, ref);
    check(
      !opts || opts.some((x) => x[0] === raw),
      "Select an available " + label(k),
    );
    let value = raw;
    if (["units", "whole", "number", "signed"].includes(t)) {
      value = cash(raw);
      check(t === "signed" || value >= 0, "Use a nonnegative amount");
      if (t === "units" || t === "whole")
        check(
          Number.isInteger(value) && (t === "whole" || value > 0),
          "Check quantity",
        );
    }
    if (t.startsWith("decimal") || t === "integer") {
      value = Number(raw);
      check(
        Number.isFinite(value) &&
          (t !== "integer" || Number.isSafeInteger(value)),
        "Invalid number",
      );
    }
    if (t === "month")
      check(/^\d{4}-(0[1-9]|1[012])$/.test(raw), "Invalid month");
    if (t === "date" || t === "timestamptz")
      check(
        Number.isFinite(Date.parse(raw)) &&
          new Date(raw.slice(0, 10)).toISOString().slice(0, 10) ===
            raw.slice(0, 10),
        "Invalid date",
      );
    if (t === "jsonb") JSON.parse(raw);
    v[k] = value;
  }
  if (f.keys.length && f.keys.every((k) => v[k] != null))
    check(
      !(d.work || []).some(
        (x) =>
          x.entity === c.entity &&
          x.id !== except &&
          x.form === f.name &&
          x.status !== "Returned" &&
          f.keys.every((k) => key(x.data[k]) === key(v[k])),
      ),
      "Duplicate company reference",
    );
  for (const [a, b] of [
    ["start_date", "end_date"],
    ["valid_from", "valid_to"],
    ["pickup", "expected_return"],
    ["starts_at", "ends_at"],
    ["effective_from", "effective_to"],
    ["period_start", "period_end"],
  ])
    if (v[a] && v[b]) check(v[a] <= v[b], "Check date range");
  if (f.name === "asset_book")
    check(
      v.basis >= v.residual && v.life_months > 0,
      "Check asset life and basis",
    );
  if (f.name === "budget_line") check(v.ceiling >= 0, "Check budget ceiling");
  if (f.name === "expense_item" && v.distance && v.rate)
    check(
      round(v.distance * v.rate) === round(v.amount),
      "Check distance × rate",
    );
  if (f.name === "booking_unit") {
    const rows = records(d, c),
      booking = (id) => rows.find((x) => x.id === id).data,
      r = booking(v.rental_booking_id);
    check(
      r.pickup < r.expected_return &&
        !rows.some(
          (x) =>
            x.id !== except &&
            x.form === f.name &&
            x.status !== "Returned" &&
            x.data.rental_item_id === v.rental_item_id &&
            booking(x.data.rental_booking_id).pickup < r.expected_return &&
            booking(x.data.rental_booking_id).expected_return > r.pickup,
        ),
      "Overlapping booking",
    );
  }
  if (f.name === "rental_settlement") {
    const unit = records(d, c).find((x) => x.id === v.booking_unit_id);
    check(
      round(v.deposit_applied + v.refund) ===
        round(unit.data.deposit_allocated) &&
        round(v.usage_charge + v.damage_charge - v.deposit_applied) ===
          round(v.amount_due),
      "Reconcile deposit, refund and remaining charges",
    );
  }
  return v;
}
function exposure(d, c, f, v) {
  const values = Object.entries(v)
    .filter(([k]) =>
      /amount|opening|closing|value|charge|salary|rate|cost|price|ceiling|taxable|gross|refund|deposit|limit|retention|total|balance|fee/.test(
        k,
      ),
    )
    .map(([, n]) => Math.abs(+n) || 0);
  if (v.movements && f.name === "Bank statement")
    values.push(
      v.movements
        .split("\n")
        .reduce((a, x) => a + Math.abs(+x.split(",")[1]), 0),
    );
  if (v.price && v.quantity) values.push(v.price * v.quantity);
  if (v.route && v.quantity)
    values.push(
      (list(d, c.b, "route").find((x) => x.id === v.route)?.price || 0) *
        v.quantity,
    );
  if (v.timesheet || v.payslip) {
    const r = d.activity?.find(
      (x) =>
        x.branch === c.b &&
        x.id === (v.timesheet || v.payslip) &&
        x.type === (v.timesheet ? "time" : "slip"),
    );
    if (r) values.push(r.net ?? r.hours * r.rate + r.allowance);
  }
  return Math.max(0, ...values);
}
export function save(d, c, name, data, submit = true, id, version) {
  const f = lookup.get(name);
  check(access(d, c, f, "Create"), "Access denied");
  const prev = id && records(d, c).find((x) => x.id === id && x.form === name);
  check(
    !id ||
      (prev &&
        prev.version === version &&
        prev.author === c.user &&
        ["Draft", "Returned"].includes(prev.status)),
    "Only your current draft or returned work can change",
  );
  const v = submit
    ? validate(d, c, f, data, id)
    : Object.fromEntries(
        f.fields.map(([k]) => [k, String(data[k] ?? "").trim()]),
      );
  check(
    access(d, c, f, "Create", exposure(d, c, f, v)),
    "Outside transaction limit",
  );
  if (submit && f.command) execute(structuredClone(d), c.b, name, v, c.user);
  const r = {
    id: id || "WF-" + uid(),
    version: (prev?.version || 0) + 1,
    form: name,
    data: v,
    entity: c.entity,
    branch: c.b,
    author: c.user,
    status: submit ? "Submitted" : "Draft",
    date: day(),
    ref: String(
      v.reference || v[f.keys[0]] || Object.values(v)[0] || name,
    ).slice(0, 60),
    history: prev?.history || [],
  };
  r.history.push({
    version: r.version,
    user: c.user,
    at: new Date().toISOString(),
    status: r.status,
    data: structuredClone(v),
  });
  d.work = [r, ...(d.work || []).filter((x) => x.id !== r.id)];
  log(d, c.user, r.status, r.id, c.b);
  return r;
}
export function decide(d, c, id, version, approve, reason) {
  const r = d.work?.find(
      (x) => x.id === id && x.entity === c.entity && x.branch === c.b,
    ),
    f = lookup.get(r?.form);
  check(
    r &&
      r.version === version &&
      r.status === "Submitted" &&
      key(c.user) !== key(r.author) &&
      reason.trim(),
    "Independent review of current evidence and a reason required",
  );
  check(
    access(d, c, f, "Review", exposure(d, c, f, r.data)),
    "Review outside permitted scope",
  );
  if (approve) {
    check(
      access(
        d,
        { ...c, user: r.author },
        f,
        "Create",
        exposure(d, c, f, r.data),
      ),
      "Preparer no longer has access. Return the request.",
    );
    const v = validate(d, c, f, r.data, id);
    if (f.command) execute(d, c.b, f.name, v, c.user);
  }
  r.status = approve ? "Approved" : "Returned";
  r.history.push({
    version,
    user: c.user,
    at: new Date().toISOString(),
    status: r.status,
    reason,
  });
  log(d, c.user, r.status, id, c.b);
}
export function summaryCSV(d, c) {
  const quote = (s) =>
    '"' +
    String(s)
      .replace(/^[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  return [
    ["Company", "Outlet", "Record", "Form", "Version", "Date", "Decision"],
    ...records(d, c)
      .filter((x) => access(d, c, lookup.get(x.form), "Export"))
      .map((x) => [
        x.entity,
        x.branch,
        x.id,
        x.form,
        x.version,
        x.date,
        x.status,
      ]),
  ]
    .map((row) => row.map(quote).join(","))
    .join("\r\n");
}

// A local recovery point covers editable evidence only. Never roll back a posted journal.
export function draftSnapshot(d, c, restore = false) {
  check(access(d, c, { modules: [29] }, "Configure"), "Recovery access denied");
  const match = (s) =>
    s.tenant === d.key &&
    s.entity === c.entity &&
    s.branch === c.b &&
    s.author === c.user;
  const eligible = records(d, c).filter(
    (x) =>
      x.author === c.user &&
      x.status === "Draft" &&
      !lookup.get(x.form).command,
  );
  if (!restore) {
    check(eligible.length, "Save an evidence draft first");
    d.draftCopies = [
      ...(d.draftCopies || []).filter((s) => !match(s)),
      {
        tenant: d.key,
        entity: c.entity,
        author: c.user,
        branch: c.b,
        at: new Date().toISOString(),
        items: structuredClone(eligible),
      },
    ];
    log(d, c.user, "Snapshot drafts", c.entity, c.b);
    return;
  }
  const snap = d.draftCopies?.find(match);
  check(snap, "No local draft snapshot for this scope");
  const changes = snap.items.filter(
    (x) =>
      eligible.some((y) => x.id === y.id && x.version < y.version) &&
      access(d, c, lookup.get(x.form), "Create"),
  );
  check(changes.length, "No changed editable drafts to restore");
  for (const x of changes) {
    const prev = eligible.find((y) => y.id === x.id);
    save(d, c, x.form, x.data, false, x.id, prev.version);
  }
  log(d, c.user, "Restored draft revisions", c.entity, c.b);
}
