import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { make, day, post, receive, payment, add, checkout } from "../engine.js";
import { issue, settle } from "../billing.js";
import {
  paySupplier,
  importStatement,
  matchLine,
  queueSale,
  syncSale,
  trial,
  closeMonth,
} from "../controls.js";
globalThis.catalog = readFileSync("modules.txt", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const b = "Colombo",
  k = "TEA-01";
function form(d, m, f, id, ...args) {
  post(d, {
    branch: b,
    i: m - 1,
    form: f,
    id,
    data: Object.fromEntries(args.map((v, n) => ["field" + n, String(v)])),
  });
}
function po(d) {
  form(d, 9, 0, "PO1", "Hill Tea", k, 10, 600, day(1));
  const r = d.reg[9][0];
  receive(d, r, 8);
  return r;
}
it("T01 accrues GRNI, holds a mismatch, matches once and pays partially", () => {
  const d = make(),
    r = po(d);
  expect(trial(d, b).accounts.GRNI).toBe(-4800);
  const bill = (n, id) => form(d, 9, 1, id, "PO1", r.grn, id, n);
  bill(6000, "B1");
  expect(r.v[5]).toBe(1200);
  expect(trial(d, b).accounts.Payables || 0).toBe(0);
  bill(4800, "B2");
  expect(() => bill(4800, "B3")).toThrow();
  paySupplier(d, b, "PO1", "BP", 3000);
  expect(trial(d, b).accounts.Payables).toBe(-1800);
  expect(trial(d, b).accounts.GRNI).toBe(0);
  expect(() => paySupplier(d, b, "PO1", "bp", 100)).toThrow();
});
it("T02 restocks at frozen cost and credits the receivable", () => {
  const d = make();
  d.reg[6].find((r) => r.v[0] === k && r.branch === b).cost = 600;
  form(d, 12, 0, "I", "Buyer", k, 4, 1000, "Delivery");
  const inv = d.reg[12][0];
  payment(d, inv, 3000, "REC", "Bank");
  form(d, 26, 0, "RET", "I", k, 1, "Resale", "none");
  form(d, 26, 1, "C", "RET", "Good", "Credit & restock", 1000);
  expect(inv.v[4]).toBe(0);
  expect(trial(d, b).accounts["Cost of sales"]).toBe(1800);
  expect(trial(d, b).accounts.Receivables).toBe(0);
});
it("checks the supplier again when posting", () => {
  const d = make();
  d.reg[10].find((r) => r.v[0] === "Hill Tea").v[5] = "Hold";
  expect(() => po(d)).toThrow();
});
it("blocks repeat payroll, uses the configured rate", () => {
  const d = make();
  d.payRate = 625;
  const run = (id) => form(d, 21, 1, id, "2027-01", "Sales", 8, 0, 0);
  run("A");
  expect(d.reg[21][0].v[5]).toBe(5000);
  expect(() => run("B")).toThrow();
});
it("preserves paid coverage on a plan change", () => {
  const d = make();
  settle(
    d,
    issue(d, { amount: 100, start: day(), end: day(120), due: day() }),
    "Paid",
  );
  form(d, 1, 1, "U", "Growth", day(), "Change", "Monthly");
  expect(d.reg[1][0].v[4]).toBe(day(120));
});
it("blocks duplicate bank lines and balances split allocations", () => {
  const d = make();
  for (const id of ["A", "B", "C", "D"]) {
    add(d, 20, [id, "Bank", 100, 0, 100, "Pending"], b);
  }
  form(d, 20, 1, "M1", "Line", "A", 0, "OK");
  expect(() => form(d, 20, 1, "M2", "line", "B", 0, "OK")).toThrow();
  importStatement(d, b, "ST1", 100, 250, "L1,150");
  matchLine(d, b, "ST1", "L1", "C", 100);
  expect(() => matchLine(d, b, "ST1", "L1", "D", 51)).toThrow();
  matchLine(d, b, "ST1", "L1", "D", 50);
  expect(() => form(d, 20, 1, "M3", "other", "D", 0, "OK")).toThrow();
});
it("blocks shift close until offline receipt replay, rejects altered replay", () => {
  const d = make(),
    args = {
      b,
      channel: "Point of sale",
      cart: { [k]: 1 },
      method: "Cash",
      client: "Guest",
      discount: 0,
    };
  const q = queueSale(d, args, "REG1");
  expect(() => form(d, 13, 1, "close", d.shifts[b].id, 5000, 0, "")).toThrow();
  const sale = syncSale(d, b, q.id);
  expect(syncSale(d, b, q.id).id).toBe(sale.id);
  expect(d.sales.length).toBe(1);
  expect(() =>
    checkout(d, { ...args, token: q.id, cart: { [k]: 2 } }),
  ).toThrow();
});
import { cancelQueued } from "../controls.js";
import { balance } from "../engine.js";
it("enforces offline capacity, protects period close and releases a cancelled reservation", () => {
  const d = make(),
    args = {
      b,
      channel: "Point of sale",
      cart: { [k]: 1 },
      method: "Cash",
      client: "Guest",
      discount: 0,
    };
  d.settings[12] = { "offline allocation": "1" };
  const q = queueSale(d, args, "R1");
  expect(() => queueSale(d, args, "R1")).toThrow();
  expect(() => closeMonth(d, day().slice(0, 7))).toThrow();
  cancelQueued(d, b, q.id, "owner", "Reprice");
  expect(balance(d, k, b).v[5]).toBe(80);
  expect(() => syncSale(d, b, q.id)).toThrow();
  closeMonth(d, day().slice(0, 7));
});
it("applies invoice payment terms and limits journal amounts", () => {
  const d = make();
  d.settings[11] = { "payment terms": "7" };
  form(d, 12, 0, "I", "Buyer", k, 1, 1000, "Delivery");
  expect(d.reg[12][0].v[5]).toBe(day(7));
  d.settings[18] = { "posting limits": "100" };
  expect(() =>
    form(d, 19, 0, "J", "J1", "Cash", "Sales", 101, day()),
  ).toThrow();
});
