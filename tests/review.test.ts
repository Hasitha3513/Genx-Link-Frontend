import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { make, day } from "../engine.js";
import { issue, payment, recordBank, balance, settle } from "../billing.js";
import {
  requestRecovery,
  activeCases,
  routeCase,
  reviewCase,
  changeAccess,
} from "../src/identity/recovery";
import {
  actorFor,
  verify,
  startSession,
  credential,
} from "../src/identity/login";
globalThis.catalog = readFileSync("modules.txt", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const fixture = () => ({
  current: "LR",
  user: "admin",
  tenants: [make(), make("Other", "XX", false)],
});
it("coalesces requests without storing secrets or exposing unknown identities", () => {
  const root = fixture(),
    d = root.tenants[1];
  for (const login of [
    "invalid",
    "missing.XX",
    "admin.MISSING",
    "admin.XX",
    "ADMIN.xx",
  ])
    expect(requestRecovery(root, login)).toBeUndefined();
  expect(activeCases(d)).toHaveLength(1);
  expect(activeCases(root.tenants[0])).toHaveLength(0);
  expect(JSON.stringify(activeCases(d))).not.toContain("admin.XX");
});
it("routes once, requires owner review for admin and closes on mandatory replacement", async () => {
  const root = fixture(),
    d = root.tenants[1];
  requestRecovery(root, "admin.XX");
  const c = activeCases(d)[0];
  expect(() => routeCase(root, "LR", c.id)).toThrow();
  routeCase(root, "XX", c.id);
  expect(() => routeCase(root, "XX", c.id)).toThrow();
  const temp = await credential("Temporary12");
  expect(() => reviewCase(d, "admin", c.id, temp)).toThrow();
  reviewCase(d, "owner", c.id, temp);
  const session = await verify(root, "admin.XX", "Temporary12");
  expect(() => startSession(root, session)).toThrow();
  startSession(root, session, await credential("Modified12", false));
  expect(c.state).toBe("Closed");
  await expect(verify(root, "admin.XX", "Temporary12")).rejects.toThrow();
});
it("does not permit owner recovery through ordinary staff controls", () => {
  const root = fixture(),
    d = root.tenants[1];
  requestRecovery(root, "owner.XX");
  for (const u of ["admin", "owner"])
    expect(() => reviewCase(d, u, activeCases(d)[0].id)).toThrow();
  root.current = "XX";
  expect(() => routeCase(root, "XX", activeCases(d)[0].id)).toThrow();
});
it("blocks sign-in if the credential was changed after verification", async () => {
  const root = fixture(),
    d = root.tenants[1];
  const session = await verify(root, "admin.XX", "XX");
  actorFor(d, "admin")!.credential = await credential("Another123");
  expect(() => startSession(root, session)).toThrow();
});
it("blocks a stale role and ignores invalid status changes", async () => {
  const root = fixture(),
    d = root.tenants[1];
  const session = await verify(root, "admin.XX", "XX");
  actorFor(d, "admin")!.v[2] = "Owner";
  expect(() => startSession(root, session)).toThrow();
  expect(() => changeAccess(root, "LR", "Active", "Self hold")).toThrow();
  expect(() => changeAccess(root, "XX", "Active", "   ")).toThrow();
  const expiry = d.reg[1][0].v[4];
  changeAccess(root, "XX", "Active", "Review needed");
  expect(() => changeAccess(root, "XX", "Active", "Stale request")).toThrow();
  changeAccess(root, "XX", "Suspended", "Review cleared");
  expect(d.accessHistory).toHaveLength(2);
  expect(d.reg[1][0].v[4]).toBe(expiry);
});
const input = { start: day(), end: day(60), due: day(), amount: 100 };
for (const bankFirst of [true, false])
  for (const success of [true, false]) {
    it(
      "allocates bank and provider exactly once bankFirst=" +
        bankFirst +
        " success=" +
        success,
      () => {
        const d = make(),
          id = issue(d, input),
          inv = d.billing[0];
        payment(d, id, "Unknown", "P1", 20);
        const bank = () => recordBank(d, id, "B1", 100);
        if (bankFirst) {
          bank();
          expect(balance(inv).held).toBe(10000);
          expect(balance(inv).available).toBe(0);
          expect(() => settle(d, id, "Paid")).toThrow();
          expect(d.reg[1][0].v[4]).toBe(day(30));
        }
        payment(d, id, success ? "Confirm" : "Fail", "P1");
        if (!bankFirst) bank();
        expect(() => recordBank(d, id, " b1 ", 100)).toThrow();
        expect(balance(inv)).toMatchObject({
          paid: 10000,
          open: 0,
          credit: success ? 2000 : 0,
          held: 0,
        });
        expect(inv.amount).toBe(100);
        expect(d.reg[1][0].v[4]).toBe(day(60));
      },
    );
  }
it("isolates references across tenants and refuses invalid deposit targets", () => {
  const [a, b] = fixture().tenants;
  const x = issue(a, input),
    y = issue(b, input);
  recordBank(a, x, "cash1", 50);
  recordBank(b, y, "cash1", 20);
  expect(() => recordBank(b, x, "cash2", 50)).toThrow();
  expect(balance(a.billing[0]).open).toBe(5000);
  expect(balance(b.billing[0]).open).toBe(8000);
});
