import { it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { make, balance, day, add, move, payment } from "../engine.js";
import { trial } from "../controls.js";
import {
  library,
  save,
  decide,
  records,
  summaryCSV,
  addEntity,
} from "../workflows/model.js";
import { requirements } from "../workflows/transactions.js";
globalThis.catalog = readFileSync("modules.txt", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const b = "Colombo",
  sku = "TEA-01",
  c = { user: "admin", b, tenant: "LR", entity: "LR" },
  review = { ...c, user: "owner" };
function approve(d, name, data, ctx = c) {
  const r = save(d, ctx, name, data);
  decide(d, { ...ctx, user: "owner" }, r.id, r.version, true, "Checked");
  return r;
}
it("P0 isolates overlapping IDs, exports and revision decisions", () => {
  const d = make(),
    v = {
      party_no: "101",
      legal_name: "Private name",
      currency: "LKR",
      party_type: "buyer",
    };
  const r = save(d, c, "party", v);
  expect(() => decide(d, c, r.id, 1, true, "self")).toThrow();
  expect(() =>
    decide(d, { ...review, b: "Kandy" }, r.id, 1, true, "other"),
  ).toThrow();
  expect(records(make("Other", "ZZ"), c)).toHaveLength(0);
  expect(records(d, { ...c, user: "guest" })).toHaveLength(0);
  addEntity(d, c, "AA");
  const a = { ...c, entity: "AA" };
  expect(records(d, a)).toHaveLength(0);
  approve(d, "party", v, a);
  decide(d, review, r.id, 1, false, "change");
  const next = save(d, c, "party", v, true, r.id, 1);
  expect(() => decide(d, review, r.id, 1, true, "stale")).toThrow();
  decide(d, review, r.id, 2, true, "ok");
  expect(next.history).toHaveLength(4);
  expect(() => decide(d, review, r.id, 2, true, "retry")).toThrow();
  expect(() => save(d, c, "party", v)).toThrow();
  expect(summaryCSV(d, a)).not.toContain(r.id);
  expect(summaryCSV(d, c)).not.toContain("Private name");
  d.accessRules = [
    {
      subject: "admin.LR",
      module: 6,
      branch: b,
      until: day(1),
      effect: "Deny",
      action: "Export",
      channel: "*",
    },
  ];
  expect(summaryCSV(d, c)).not.toContain(r.id);
});
it("route delivers once, collects, deposits and unloads", () => {
  const d = make(),
    route = "R1",
    run = (name, v) => approve(d, "Route " + name, { route, ...v });
  run("load", {
    reference: route,
    sku,
    quantity: 5,
    customer: "Buyer",
    price: 1000,
    vehicle: "V-42",
  });
  const sale = run("delivery", { quantity: 4, reference: "I1" });
  expect(() => decide(d, review, sale.id, 1, true, "retry")).toThrow();
  run("collection", { invoice: "I1", reference: "C1", amount: 3000 });
  expect(() => approve(d, "Close route", { route })).toThrow();
  run("deposit", { reference: "D1", amount: 3000 });
  run("unload", { quantity: 1 });
  approve(d, "Close route", { route });
  expect(balance(d, sku, b).v[5]).toBe(76);
  expect(trial(d, b).accounts["Cash in transit"]).toBe(0);
  expect(d.reg[12][0].v[4]).toBe(1000);
});
it("T03 freezes employee rates, settles liabilities and revokes membership", () => {
  const d = make(),
    employee_id = "E1",
    period = day().slice(0, 7),
    timesheet = employee_id + "/" + period;
  const m = add(d, 3, ["test.LR", b, "Buyer", "Today", day(30), "Active"], b);
  approve(d, "Hire employee", {
    reference: employee_id,
    employee: "Demo",
    member: "test.LR",
    start: day(),
    contract: "signed",
    roster: "Day",
  });
  approve(d, "Approved time", {
    employee_id,
    period,
    hours: 8,
    allowance: 100,
    deductions: 200,
  });
  approve(d, "Pay rate", { hourly_rate: 700 });
  approve(d, "Payroll run", { timesheet });
  expect(d.reg[21][0].v[5]).toBe(3900);
  const exit = () =>
    approve(d, "Employee exit", {
      employee_id,
      exit_date: day(),
      clearance: "assets back",
    });
  expect(exit).toThrow();
  approve(d, "Pay employee", { payslip: timesheet, reference: "PAY1" });
  exit();
  expect(m.v[5]).toBe("Suspended");
  expect(trial(d, b).accounts["Payroll payable"]).toBe(0);
});
it("T04 reconciles BOM, shortage and finished value", () => {
  const d = make(),
    v = {
      reference: "B",
      component: sku,
      output: "CIN-02",
      planned: 10,
      per_unit: 2,
      good: 10,
      scrap: 0,
      unit_cost: 100,
      conversion: 500,
      finished_value: 2500,
    };
  move(d, sku, b, -68, "use");
  expect(requirements(d, b, v).shortage).toBe(8);
  expect(() => save(d, c, "Production batch", v)).toThrow();
  move(d, sku, b, 8, "receive");
  expect(() =>
    save(d, c, "Production batch", { ...v, finished_value: 2000 }),
  ).toThrow();
  approve(d, "Production batch", v);
  expect(trial(d, b).accounts["Work in progress"]).toBe(0);
  expect(d.activity[0].value).toBe(2500);
});
it("T05 moves 12, receives 11 and resolves the final unit as loss", () => {
  const d = make(),
    destination = "Kandy";
  approve(d, "Site dispatch", {
    reference: "TX",
    destination,
    sku,
    quantity: 12,
  });
  approve(
    d,
    "Site receipt",
    { shipment: "TX", quantity: 11, damaged: 1 },
    { ...c, b: destination },
  );
  expect(d.reg[8][0].v[5]).toBe(1);
  expect(balance(d, sku, destination).v[5]).toBe(10);
  approve(d, "Transfer loss", {
    transfer: "TX",
    quantity: 1,
    reason: "Broken",
  });
  expect(d.reg[8][0].v[5]).toBe(0);
});
it("T06 invoices only collectible amounts and releases retention once", () => {
  const d = make();
  approve(d, "Certify milestone", {
    reference: "M",
    contract: "S",
    customer: "Sample",
    certificate: "C",
    amount: 100000,
    retention: 5000,
    release_condition: "Signed",
  });
  const inv = d.reg[12][0];
  expect(inv.v[4]).toBe(95000);
  payment(d, inv, 95000, "BANK", "Bank");
  const release = () =>
    approve(d, "Release retention", {
      milestone: "M",
      evidence: "Signed",
      amount: 5000,
    });
  release();
  expect(release).toThrow();
  expect(inv.v[4]).toBe(5000);
  expect(trial(d, b).accounts.Retention).toBe(0);
});
it("prevents budget overspend on stale approvals", () => {
  const d = make();
  approve(d, "Budget approval", {
    reference: "B",
    project: "Shop",
    ceiling: 200,
  });
  const v = {
    budget: "B",
    reference: "EXP1",
    receipt: "R1",
    category: "Travel",
    amount: 150,
  };
  const r = save(d, c, "Expense settlement", v);
  approve(d, "Expense settlement", { ...v, reference: "EXP2", receipt: "R2" });
  expect(() => decide(d, review, r.id, 1, true, "OK")).toThrow();
  expect(r.status).toBe("Submitted");
});
it("references resolve across 39 areas and all 550 forms support scoped drafts", () => {
  const regs = library.filter((x) => !x.command);
  expect(new Set(regs.map((x) => x.id)).size).toBe(256);
  expect(new Set(regs.map((x) => x.domain)).size).toBe(39);
  expect(new Set(regs.map((x) => x.name)).size).toBe(550);
  const d = make();
  for (const f of regs) {
    for (const [, , , ref] of f.fields)
      if (ref) expect(regs.some((r) => r.name === ref)).toBe(true);
    expect(save(d, c, f.name, {}, false).status).toBe("Draft");
  }
  expect(records(d, c).length).toBe(550);
});
import { draftSnapshot } from "../workflows/model.js";
it("restores only the signed-in preparer's scoped drafts without undoing approvals", () => {
  const d = make();
  addEntity(d, c, "AA");
  const a = { ...c, entity: "AA" };
  const s = save(d, c, "party", { legal_name: "Original" }, false);
  const other = save(d, a, "party", { legal_name: "Other" }, false);
  draftSnapshot(d, c);
  save(d, c, "party", { legal_name: "Changed" }, false, s.id, 1);
  expect(() => draftSnapshot(d, a, true)).toThrow();
  expect(() => draftSnapshot(d, review, true)).toThrow();
  draftSnapshot(d, c, true);
  expect(records(d, c)[0].data.legal_name).toBe("Original");
  expect(records(d, c)[0].version).toBe(3);
  expect(records(d, a)[0]).toEqual(other);
});
it("carries a synthetic record through independent review for each standard register", () => {
  const d = make(),
    ids = new Map(),
    pending = new Set(library.filter((f) => !f.command));
  while (pending.size) {
    const prev = pending.size;
    for (const f of pending) {
      if (f.fields.some(([, , req, ref]) => ref && req && !ids.has(ref)))
        continue;
      const data = {};
      for (const [k, t, req, ref] of f.fields) {
        if (!req) continue;
        data[k] = ref
          ? ids.get(ref)
          : t === "boolean"
            ? "No"
            : t === "jsonb"
              ? "{}"
              : t === "time"
                ? "10:00"
                : t === "date" || t === "timestamptz"
                  ? day(k === "expected_return" ? 2 : 0)
                  : t === "integer" || t.startsWith("decimal")
                    ? 1
                    : "DEMO";
      }
      if (f.name === "rental_settlement")
        Object.assign(data, {
          refund: 0,
          deposit_applied: 1,
          amount_due: 1,
          damage_charge: 1,
          usage_charge: 1,
        });
      const r = approve(d, f.name, data);
      ids.set(f.name, r.id);
      pending.delete(f);
    }
    expect(pending.size).toBeLessThan(prev);
  }
  expect(records(d, c).filter((x) => x.status === "Approved")).toHaveLength(
    550,
  );
}, 60000);
it("blocks execution after a preparer's access is revoked", () => {
  const d = make(),
    r = save(d, c, "Pay rate", { hourly_rate: 640 });
  d.reg[3].find((x) => x.v[0] === "admin.LR").v[5] = "Suspended";
  expect(() => decide(d, review, r.id, 1, true, "check")).toThrow();
  expect(d.payRate).toBeUndefined();
});
it("settles approved supplier payments against signed statement lines", () => {
  const d = make();
  d.reg[9][0].dueBalance = 4800;
  approve(d, "Supplier payment", {
    po: "PO-41",
    reference: "BP",
    amount: 3000,
  });
  approve(d, "Bank statement", {
    reference: "ST",
    opening: 5000,
    closing: 2000,
    movements: "L1,-3000",
  });
  approve(d, "Allocate bank line", {
    statement: "ST",
    line: "L1",
    payment: "BP",
    amount: 3000,
  });
  expect(d.reg[20][0].v[5]).toBe("Matched");
  expect(d.reg[9][0].dueBalance).toBe(1800);
});
it("calculates estimates and prevents repeated depreciation", () => {
  const d = make();
  approve(d, "Tax estimate", {
    reference: "EST",
    taxable: 200,
    rate: 5,
    effective: day(),
  });
  expect(d.activity[0].tax).toBe(10);
  approve(d, "Asset acquisition", {
    reference: "A",
    asset: "Truck",
    cost: 1100,
    residual: 100,
    months: 10,
  });
  const run = () =>
    approve(d, "Depreciation", { asset_id: "A", period: day().slice(0, 7) });
  run();
  expect(run).toThrow();
  expect(d.activity[0].book).toBe(1000);
});
