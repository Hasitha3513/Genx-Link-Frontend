import { number } from "./engine.js";
import {
  check,
  round,
  day,
  journal,
  add,
  checkout,
  move,
  log,
} from "./engine.js";
export const key = (x) =>
  String(x ?? "")
    .trim()
    .toUpperCase();
export function cash(n) {
  check(
    String(n).trim() !== "" &&
      Number.isSafeInteger(Math.round(n * 100)) &&
      round(n) === +n,
    "Enter an amount with up to two decimals",
  );
  return +n;
}
export function paySupplier(d, b, po, id, n) {
  const r = d.reg[9].find((x) => x.branch === b && x.v[0] === po);
  check(
    r &&
      cash(n) > 0 &&
      n <= r.dueBalance &&
      n <= number(d, 20, "approval ceiling", Number.MAX_SAFE_INTEGER),
    "Check matched payable balance",
  );
  check(
    key(id) && !d.reg[20].some((x) => key(x.v[0]) === key(id)),
    "Duplicate payment reference",
  );
  journal(d, b, id, "Payables", "Bank", n);
  r.dueBalance = round(r.dueBalance - n);
  add(d, 20, [id, "Supplier", -n, 0, -n, "Pending"], b, { po });
}
export function importStatement(d, b, id, opening, closing, text) {
  id = key(id);
  opening = cash(opening);
  closing = cash(closing);
  const used = new Set(
    d.reg[20].filter((x) => x.branch === b).map((x) => key(x.bankLine)),
  );
  for (const s of d.statements || [])
    if (s.branch === b) {
      check(s.id !== id, "Duplicate statement");
      s.lines.forEach((l) => used.add(l.id));
    }
  const lines = text
    .trim()
    .split(/\r?\n/)
    .map((row) => {
      const [source, value, ...tail] = row.split(","),
        id = key(source),
        amount = cash(value);
      check(
        id && amount && !tail.length && !used.has(id),
        "Duplicate or invalid statement line",
      );
      used.add(id);
      return { id, amount, left: Math.abs(amount), matches: [] };
    });
  check(
    id && lines.reduce((t, l) => round(t + l.amount), opening) === closing,
    "Opening + movements must equal closing",
  );
  (d.statements ??= []).push({
    branch: b,
    id,
    opening,
    closing,
    lines,
    date: day(),
  });
}
export function matchLine(d, b, id, line, ref, n) {
  const l = d.statements
    ?.find((x) => x.branch === b && x.id === key(id))
    ?.lines.find((x) => x.id === key(line));
  const p = d.reg[20].find((x) => x.branch === b && key(x.v[0]) === key(ref));
  check(
    l &&
      p &&
      p.v[5] === "Pending" &&
      p.v[4] * l.amount > 0 &&
      cash(n) > 0 &&
      n <= l.left &&
      n <= round(Math.abs(p.v[4]) - (p.allocated || 0)) &&
      !l.matches.some((x) => key(x.ref) === key(ref)),
    "Check direction, duplicate allocation or remaining balances",
  );
  l.matches.push({ ref, n });
  l.left = round(l.left - n);
  p.allocated = round((p.allocated || 0) + n);
  if (p.allocated === Math.abs(p.v[4])) p.v[5] = "Matched";
}
export function trial(d, b, month) {
  const accounts = Object.create(null);
  let debit = 0,
    credit = 0;
  for (const { v, branch } of d.reg[19]) {
    if ((b && branch !== b) || (month && v[4] !== month)) continue;
    accounts[v[1]] = round((accounts[v[1]] || 0) + v[2] - v[3]);
    debit = round(debit + v[2]);
    credit = round(credit + v[3]);
  }
  return { accounts, debit, credit };
}
export function closeMonth(d, month) {
  check(/^\d{4}-(0[1-9]|1[012])$/.test(month), "Select a posting month");
  const { debit, credit } = trial(d, null, month);
  check(
    debit === credit &&
      !d.offlineQueue?.some((q) => !q.sale && q.date.startsWith(month)) &&
      !d.statements?.some(
        (s) => s.date.startsWith(month) && s.lines.some((l) => l.left),
      ) &&
      !d.reg[9].some((p) => p.v[5] && p.bills?.at(-1)?.date.startsWith(month)),
    "Check trial balance, invoice holds, bank lines and unsent receipts",
  );
  d.closed = [...new Set([...d.closed, month])];
}
export function queueSale(d, args, device) {
  const { b, cart, channel } = args,
    shift = d.shifts[b];
  check(
    shift &&
      key(device) &&
      channel === "Point of sale" &&
      !args.held &&
      !args.coupon &&
      !args.redeem,
    "Open a shift and use a fresh basket without rewards or coupons",
  );
  check(
    (d.offlineQueue || []).filter((q) => q.branch === b && !q.sale).length <
      number(d, 13, "offline allocation", 100),
    "Offline receipt limit reached",
  );
  const seq = (d.queueSequence || 0) + 1,
    id = "OFF-" + key(device) + "-" + seq;
  const payload = structuredClone({ ...args, token: id });
  const preview = checkout(structuredClone(d), payload);
  for (const [k, n] of Object.entries(cart)) if (n) move(d, k, b, 0, id, n);
  d.queueSequence = seq;
  const q = {
    id,
    branch: b,
    shift: shift.id,
    date: day(),
    payload,
    total: preview.total,
    lines: preview.lines,
  };
  (d.offlineQueue ??= []).push(q);
  log(d, shift.operator, "Queued receipt", id, b);
  return q;
}
export function syncSale(d, b, id) {
  const q = d.offlineQueue?.find((x) => x.id === id && x.branch === b);
  check(q && q.payload.b === b && q.payload.token === id, "Unknown receipt");
  if (q.sale) return checkout(d, q.payload);
  check(d.shifts[b]?.id === q.shift, "Register changed");
  const next = structuredClone(d);
  for (const [k, n] of Object.entries(q.payload.cart))
    if (n) move(next, k, b, 0, id, -n);
  const sale = checkout(next, q.payload);
  check(
    q.total === sale.total &&
      JSON.stringify(q.lines.map((x) => [x.sku, x.q, x.price, x.cost])) ===
        JSON.stringify(sale.lines.map((x) => [x.sku, x.q, x.price, x.cost])),
    "Price or item changed. Review queued sale",
  );
  next.offlineQueue.find((x) => x.id === id).sale = sale.id;
  Object.assign(d, next);
  return sale;
}
export function cancelQueued(d, b, id, user, reason) {
  const q = d.offlineQueue?.find((x) => x.branch === b && x.id === id);
  check(
    q && !q.sale && reason?.trim(),
    "Choose an unsent receipt and enter a cancellation reason",
  );
  for (const [k, n] of Object.entries(q.payload.cart))
    if (n) move(d, k, b, 0, id, -n);
  d.offlineQueue = d.offlineQueue.filter((x) => x !== q);
  (d.cancelledReceipts ??= []).push({
    id,
    branch: b,
    user,
    reason,
    date: day(),
  });
  log(d, user, "Cancelled unsent receipt", id, b);
}
