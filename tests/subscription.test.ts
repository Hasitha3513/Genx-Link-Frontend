import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { make, day } from "../engine.js";
import { balance, issue, monthly, renew, settle, payment } from "../billing.js";
import { platform } from "../src/identity/login";
globalThis.catalog = readFileSync("modules.txt", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const quote = {
  month: "2028-02",
  seats: 10,
  extra: 2,
  days: 15,
  addon: 1500,
  rate: 1000,
};
const fields = { start: day(), end: day(60), due: day(), amount: 100 };
it("counts actual calendar days and excludes one-off proration from next month", () => {
  const q = monthly(quote);
  expect(q.end).toBe("2028-02-29");
  expect(q.terms.prorated).toBe(103448);
  expect(q.terms.forecast).toBe(1350000);
  expect(() => monthly({ ...quote, days: 30 })).toThrow();
});
it("free months produce a single noncollectible statement", () => {
  const d = make(),
    f = { ...quote, due: day(), seats: 0, extra: 0, addon: 0 };
  const id = issue(d, f);
  expect(d.billing[0].state).toBe("Statement");
  expect(() => issue(d, f)).toThrow();
  expect(() => settle(d, id, "Paid")).toThrow();
});
it("rejects fractional cents, impossible dates and excess seats", () => {
  const d = make();
  expect(() => issue(d, { ...fields, amount: 0.001 })).toThrow();
  expect(() => issue(d, { ...fields, start: "2025-02-29" })).toThrow();
  d.limits = { seats: 11 };
  expect(() => issue(d, { ...quote, due: day() })).toThrow();
});
it("freezes quoted terms and blocks overlapping fixed dates", () => {
  const d = make(),
    f = { ...quote, due: day() };
  issue(d, f);
  f.rate = 0;
  expect(d.billing[0].terms.unit).toBe(100000);
  expect(() =>
    issue(d, { ...fields, start: "2028-02-29", end: "2028-03-01" }),
  ).toThrow();
});
it("FX19 blocks another debit during unknown outcome then releases on failure", () => {
  const d = make(),
    id = issue(d, fields),
    i = d.billing[0];
  payment(d, id, "Unknown", "a", 30);
  expect(balance(i).available).toBe(0);
  expect(() => payment(d, id, "Receive", "b", 70)).toThrow();
  expect(() => settle(d, id, "Void")).toThrow();
  payment(d, id, "Fail", "A");
  expect(balance(i).available).toBe(10000);
});
it("FX20 scopes a timeout to one invoice and confirms it once", () => {
  const d = make(),
    id = issue(d, fields),
    i = d.billing[0];
  issue(d, { ...fields, start: day(61), end: day(66), amount: 20 });
  payment(d, id, "Unknown", "A", 30);
  expect(balance(d.billing[0]).available).toBe(2000);
  payment(d, id, "Confirm", "A");
  expect(() => payment(d, id, "Confirm", "A")).toThrow();
  expect(balance(i).available).toBe(7000);
  expect(i.receipts).toHaveLength(1);
});
it("rejects duplicate references and overpayment without losing partial credit", () => {
  const d = make(),
    id = issue(d, fields);
  payment(d, id, "Receive", "abc", 30);
  expect(() => payment(d, id, "Receive", " ABC ", 30)).toThrow();
  expect(() => payment(d, id, "Receive", "next", 71)).toThrow();
  expect(() => settle(d, id, "Void")).toThrow();
  expect(d.reg[1][0].v[4]).toBe(day(30));
  settle(d, id, "Paid");
  expect(balance(d.billing[0]).paid).toBe(10000);
});
it("renews linked managers without overriding employment limits or holds", () => {
  const d = make();
  d.status = "Suspended";
  d.reg[3][0].v[4] = day(30);
  d.reg[3][1].v[4] = day(8);
  settle(d, issue(d, fields), "Paid");
  expect(d.reg[3][0].v[4]).toBe(day(60));
  expect(d.reg[3][1].v[4]).toBe(day(8));
  expect(d.status).toBe("Suspended");
  expect(() => renew(d, day(50))).toThrow();
});
it("future paid coverage starts only after a gap is bridged", () => {
  const d = make();
  settle(d, issue(d, { ...fields, start: day(45) }), "Paid");
  expect(d.reg[1][0].v[4]).toBe(day(30));
  renew(d, day(44));
  expect(d.reg[1][0].v[4]).toBe(day(60));
});
it("keeps legacy paid records readable and tenant cash separate", () => {
  const a = make(),
    b = make("Other", "XX");
  payment(a, issue(a, fields), "Receive", "ABC", 5);
  payment(b, issue(b, fields), "Receive", "ABC", 6);
  expect(balance({ amount: 25, state: "Paid" }).paid).toBe(2500);
  expect(balance(a.billing[0]).paid).toBe(500);
  expect(balance(b.billing[0]).paid).toBe(600);
});
it("rejects manager role inheritance outside the two demo operators", () => {
  const a = make(),
    m = a.reg[3][0];
  expect(platform(a, m)).toBe(true);
  m.v[0] = "other.LR";
  expect(platform(a, m)).toBe(false);
  m.v[0] = "owner.LR";
  a.status = "Suspended";
  expect(platform(a, m)).toBe(false);
});
