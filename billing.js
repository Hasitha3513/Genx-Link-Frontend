import { day, log, check, uid } from "./engine.js";

const validDate = (s) =>
  typeof s === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  Number.isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s;
export function minor(value) {
  const text = String(value).trim();
  check(
    /^\d{1,10}(\.\d{1,2})?$/.test(text),
    "Use a positive LKR amount with at most two decimal places",
  );
  const [whole, decimal = ""] = text.split(".");
  const n = Number(whole) * 100 + Number(decimal.padEnd(2, "0"));
  check(n > 0, "Enter an amount above zero");
  return n;
}
export function monthly({ month, seats, rate, extra, days, addon }) {
  check(validDate(month + "-01"), "Select a billing month");
  const final = new Date(month + "-01");
  final.setUTCMonth(final.getUTCMonth() + 1, 0);
  const count = final.getUTCDate();
  const integer = (s, max) => /^\d+$/.test(String(s)) && Number(s) <= max;
  check(
    integer(seats, 5000) &&
      integer(extra, 5000) &&
      integer(days, count) &&
      (!+extra || +days > 0),
    "Check seats and active days for this month",
  );
  const unit = minor(rate);
  check(
    unit <= 100000000 && +seats + +extra <= 5000,
    "Rate or seat limit exceeded",
  );
  const fixed = /^0(\.0{1,2})?$/.test(String(addon)) ? 0 : minor(addon);
  const prorated = Math.floor((unit * extra * days + count / 2) / count);
  const total = unit * seats + prorated + fixed;
  check(total <= 999999999999, "Monthly total too large");
  return {
    start: month + "-01",
    end: final.toISOString().slice(0, 10),
    amount: total / 100,
    terms: {
      seats: +seats,
      extra: +extra,
      days: +days,
      count,
      unit,
      fixed,
      prorated,
      forecast: (+seats + +extra) * unit + fixed,
    },
  };
}
function extend(d, end) {
  const company = d.reg[1][0].v,
    previous = company[4];
  if (end <= previous) return;
  for (const m of d.reg[3]) {
    if (
      ["Owner", "Company admin"].includes(m.v[2]) &&
      m.v[4] === previous &&
      m.followSubscription !== false
    )
      m.v[4] = end;
  }
  company[4] = end;
}
export function applyCoverage(d) {
  // Include adjacent paid intervals. A future purchase never fills an unpaid gap.
  for (const x of [...(d.billing || [])]
    .filter((i) => i.state === "Paid")
    .sort((a, b) => a.start.localeCompare(b.start))) {
    const through = d.reg[1][0].v[4];
    if (
      x.start <= day() ||
      Date.parse(x.start) <= Date.parse(through) + 86400000
    )
      extend(d, x.end);
  }
}
export function renew(d, end) {
  check(
    validDate(end) && end >= day() && end >= d.reg[1][0].v[4],
    "Renewal cannot shorten existing coverage",
  );
  extend(d, end);
  applyCoverage(d);
  log(d, "Platform", "Subscription renewed", d.key + " through " + end);
}
export function issue(d, input) {
  const { start, end, amount, terms } = input.month ? monthly(input) : input;
  const due = input.due;
  check(
    [start, end, due].every(validDate) && start <= end && due >= day(),
    "Check coverage and due dates",
  );
  if (terms && d.limits?.seats)
    check(
      terms.seats + terms.extra <= d.limits.seats,
      "Plan seat limit exceeded",
    );
  const gross = input.month && amount === 0 ? 0 : minor(amount);
  const docs = (d.billing ??= []);
  check(
    !docs.some((x) => x.start <= end && x.end >= start && x.state !== "Void"),
    "An invoice already covers this period",
  );
  const inv = {
    id: (gross ? "SUB-" : "STMT-") + d.key + "-" + uid(),
    date: day(),
    company: d.name,
    contact: d.profile.contact,
    registration: d.profile.registration,
    plan: d.reg[1][0].v[3],
    start,
    end,
    due,
    amount: gross / 100,
    gross,
    terms,
    currency: "LKR",
    state: gross ? "Issued" : "Statement",
    receipts: [],
  };
  docs.unshift(inv);
  log(
    d,
    "Platform",
    gross ? "Issued subscription invoice" : "Zero statement",
    inv.id,
  );
  return inv.id;
}
export function balance(i) {
  const gross = i.gross ?? Math.round(i.amount * 100);
  const paid =
    i.state === "Paid"
      ? gross
      : (i.receipts || []).reduce((n, r) => n + r.amount, 0);
  const open = i.state === "Void" ? 0 : gross - paid;
  return {
    open,
    paid,
    held: (i.bankEvidence ?? []).reduce(
      (v, x) => v + (x.applied === undefined ? x.amount : 0),
      0,
    ),
    credit: (i.bankEvidence ?? []).reduce(
      (v, x) => v + (x.applied === undefined ? 0 : x.amount - x.applied),
      0,
    ),
    available: i.pending ? 0 : open,
    overdue: i.due < day() ? open : 0,
  };
}
function referenceKey(d, reference) {
  const ref = String(reference ?? "")
    .trim()
    .toUpperCase();
  check(
    /^[A-Z0-9_-]{1,64}$/.test(ref),
    "Use a payment reference of 1–64 letters, digits, underscores or hyphens",
  );
  check(
    !d.billing.some(
      (x) =>
        x.pending?.ref === ref ||
        x.receipts?.some((r) => r.ref === ref) ||
        x.failed?.includes(ref) ||
        x.bankEvidence?.some((r) => r.ref === ref),
    ),
    "Payment reference already used",
  );
  return ref;
}
function reconcile(d, i) {
  if (i.pending) return;
  for (const bank of i.bankEvidence ?? []) {
    if (bank.applied !== undefined) continue;
    bank.applied = Math.min(balance(i).open, bank.amount);
    if (bank.applied > 0)
      (i.receipts ??= []).push({
        ref: bank.ref,
        date: bank.date,
        amount: bank.applied,
      });
  }
  if (!balance(i).open && i.state === "Issued") {
    i.state = "Paid";
    i.closed = day();
    applyCoverage(d);
  }
}
// Bank evidence represents cash already received, never a new collection attempt.
export function recordBank(d, id, reference, amount) {
  const i = d.billing?.find((x) => x.id === id);
  check(
    i && ["Issued", "Paid"].includes(i.state),
    "Select an issued or paid invoice",
  );
  const ref = referenceKey(d, reference);
  const cents = minor(amount);
  (i.bankEvidence ??= []).push({ ref, amount: cents, date: day() });
  reconcile(d, i);
  log(d, "Platform", "Verified bank evidence", id + " " + ref);
}
export function payment(d, id, action, reference, amount) {
  const i = d.billing?.find((x) => x.id === id);
  check(i?.state === "Issued", "Invoice already closed");
  const { open } = balance(i);
  if (action === "Void") {
    check(
      !i.pending && !i.receipts?.length,
      "Resolve pending or applied payments before voiding",
    );
    i.state = "Void";
    i.closed = day();
  } else {
    let receipt;
    if (action === "Confirm" || action === "Fail") {
      check(
        i.pending && i.pending.ref === reference,
        "Unknown or stale attempt",
      );
      receipt = i.pending;
      delete i.pending;
    } else {
      check(!i.pending, "Resolve the unknown payment first");
      check(
        action === "Receive" || action === "Unknown",
        "Invalid payment action",
      );
      const ref = referenceKey(d, reference);
      receipt = { ref, amount: minor(amount), date: day() };
      check(receipt.amount <= open, "Amount exceeds the open balance");
    }
    if (action === "Unknown") i.pending = receipt;
    else if (action === "Fail") (i.failed ??= []).push(receipt.ref);
    else {
      (i.receipts ??= []).push({ ...receipt, date: day() });
    }
    reconcile(d, i);
    reference = receipt.ref;
  }
  log(d, "Platform", "Subscription " + action, id + " " + (reference || ""));
}
export function settle(d, id, state) {
  const i = d.billing?.find((x) => x.id === id);
  check(
    i?.state === "Issued" && ["Paid", "Void"].includes(state),
    "Invoice already closed",
  );
  return state === "Void"
    ? payment(d, id, "Void")
    : payment(d, id, "Receive", "DEMO-" + id, balance(i).open / 100);
}
