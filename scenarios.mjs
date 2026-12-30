import {
  make,
  post,
  day,
  move,
  receive,
  pricing,
  checkout,
  balance,
  branches,
  privateAccess,
  sum,
  release,
} from "./engine.js";
import { resolve, visible } from "./store.js";
import { execute } from "./actions.js";
import fs from "node:fs";
import assert from "node:assert/strict";
import test from "node:test";
globalThis.catalog = fs
  .readFileSync("modules.txt", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const a = day(),
  b = day(5),
  h = "TEA-01",
  z = "Colombo";
const values = [
  [
    ["Retail", "LR", "500", "LK", "contact"],
    ["Pro", b, "Growth", "Monthly"],
  ],
  [
    ["Galle", "Lane", "South", "A", a],
    [z, "D-10", "1", "AM"],
  ],
  [
    ["tester", "LR", "E1", "Cashier", z],
    ["tester.LR", a, "Leave", "All"],
  ],
  [
    ["New role", "9", "View", "Own", "Cost"],
    ["Branch", "=", "1", "Deny", b],
  ],
  [
    ["Retailer", "Food", "Food", "People", "West"],
    ["B2B", "Sell", "EV", a],
  ],
  [
    ["TEA-91", "Tea", "Tea", "g", "990"],
    ["TEA-91", "POS", "120", a, b],
  ],
  [
    [h, z, "LOT", "100", a],
    [h, "4", "Remove", "Waste", "123"],
  ],
  [
    ["A", "B", h, "Lot", "3"],
    ["R8", "2", "0", "Amal"],
  ],
  [
    ["Hill Tea", h, "10", "30", b],
    ["R9", "GRN", "INV", "240"],
  ],
  [
    ["Vendor", "100", "Tea", "Tel", "30"],
    ["Vendor", "***123", "E1", "Moved"],
  ],
  [
    ["Retail", "C", h, "10", a],
    ["R11", "100", "200", "Release"],
  ],
  [
    ["Guest", h, "3", "100", "Collect"],
    ["R12", "RC-35", "100", a],
  ],
  [
    ["03", "Cashier", "1000", a],
    ["R13", "1000", "0", "None"],
  ],
  [
    [h, "B2C", "West", "123", a],
    ["West", b, "2", z],
  ],
  [
    ["Hill Tea", h, "10", b, "A1"],
    ["A1", "450", b, "Basic"],
  ],
  [
    ["Customer", "Mobile", "West", "EN", "Yes"],
    ["Customer", "Staff", b, "Email", "Reminder"],
  ],
  [
    ["Points", "100", "2", a],
    ["S. Perera", "ORDER", "5", "Correction"],
  ],
  [
    [h, "1", "CIN-02", "10", "Box"],
    ["R18", "10", "9", "1", "LOT-21"],
  ],
  [
    ["A1", "Cash", "Sales", "20", a],
    ["JOURNAL", a, "Refund", "2026"],
  ],
  [
    ["INV-88", "CARD", "300", "Bank", a],
    ["L1", "CARD", "2", "Fee"],
  ],
  [
    ["EMP-1", "S", z, a, "G2"],
    ["Jan", "Sales", "100", "500", "100"],
  ],
  [
    ["R1", "V-42", "D", a, "10"],
    ["R1", "Delivered", "P1", "100"],
  ],
  [
    ["ABC", "Car", z, "1", b],
    ["ABC", b, "101", "Service", "30"],
  ],
  [
    ["Partner", "West", a, b, "5"],
    ["Partner", "Jan", "200", "20"],
  ],
  [
    ["Discount", "POS", "10", a, b],
    ["TEN", "100", "1", "Everyone"],
  ],
  [
    ["ORDER", h, "1", "Damage", "A1"],
    ["R26", "Damaged", "Quarantine", "100"],
  ],
  [
    ["Sales", "City", "Bar", "Daily", z],
    ["Sales", "Owner", "Daily", "CSV"],
  ],
  [
    ["Sales", "Week", z, "Sales"],
    ["R28", "Accepted", "OK", "1"],
  ],
  [
    ["EV", "High", "West", "Audit"],
    ["LR", "Reason", "15", "T1"],
  ],
  [
    ["Discount ceiling", z, "2", a, "Limit"],
    ["V1", z, "Reverse", a],
  ],
];
function request(m, form, values) {
  const fields = catalog[m - 1][4 + form].split(":")[1].split(",");
  assert.equal(fields.length, values.length);
  return {
    id: "R" + m + (form ? "B" : ""),
    branch: z,
    i: m - 1,
    form,
    data: Object.fromEntries(fields.map((x, i) => [x, values[i]])),
  };
}
function buy(d, patch = {}) {
  return checkout(d, {
    b: z,
    channel: "Point of sale",
    cart: { [h]: 1 },
    method: "Cash",
    client: "S. Perera",
    ...patch,
  });
}
for (let m = 1; m <= 30; m++)
  test("M" + m + " · both submissions", () => {
    const d = make();
    d.owner = true;
    if (m === 13) delete d.shifts[z];
    const [first, second] = structuredClone(values[m - 1]);
    if (m === 17 || m === 26) {
      const s = buy(d);
      if (m === 17) second[1] = s.id;
      else first[0] = s.id;
    }
    if (m === 30) d.history = [{ id: "V1", i: 0, old: {} }];
    post(d, request(m, 0, first));
    if (m === 9) {
      receive(d, d.reg[9][0], 8);
      second[1] = d.reg[9][0].grn;
    }
    if (m === 19) second[0] = d.reg[19][0].v[0];
    post(d, request(m, 1, second));
    if (m === 7) assert.equal(balance(d, h, z).v[5], 76);
    if (m === 8) assert.equal(d.reg[8][0].v[5], 1);
    if (m === 9) assert.equal(d.reg[9][0].v[5], 0);
    if (m === 12) assert.equal(d.reg[12][0].v[4], 200);
    if (m === 20) assert.equal(d.reg[20][0].v[4], 298);
    if (m === 24) assert.equal(d.reg[24][0].v[5], 9);
    if (m === 26) assert.equal(balance(d, h, z).v[5], 79);
  });
test("Tenant suffix, access revocation, non-owner and suspended tenant", () => {
  const d = make(),
    r = { tenants: [d, make("Other", "XYZ", false)] };
  resolve(r, "owner.LR", "LR");
  assert(privateAccess(d));
  resolve(r, "admin.LR", "LR");
  assert(!privateAccess(d));
  assert.throws(() => resolve(r, "admin.XYZ", "LR"));
  r.tenants[1].status = "Suspended";
  assert.throws(() => resolve(r, "owner.XYZ", "XYZ"));
  post(d, request(3, 0, values[2][0]));
  assert(visible(d, "tester", 13));
  assert(!visible(d, "tester", 15));
  post(d, request(3, 1, values[2][1]));
  assert.throws(() => resolve(r, "tester.LR", "LR"));
});
test("Reservation, last unit contention and release", () => {
  const d = make();
  move(d, h, z, 0, "H", 80);
  assert.throws(() => buy(d));
  release(d, { id: "H", cart: { [h]: 80 }, branch: z, web: true });
  buy(d, { cart: { [h]: 80 } });
  assert.throws(() => buy(d));
  assert.equal(balance(d, h, z).v[5], 0);
});
test("Duplicate barcode, provider reference, branch limit and period lock", () => {
  const d = make();
  assert.throws(() =>
    post(d, request(6, 0, ["P", "Tea", "Tea", "g", "200103"])),
  );
  buy(d, { ref: "ABC" });
  assert.throws(() => buy(d, { ref: "ABC" }));
  assert.throws(() => buy(d, { discount: 8 }));
  assert.throws(() =>
    post(d, request(30, 0, ["Discount ceiling", z, "8", a, "Exception"])),
  );
  d.closed = [a.slice(0, 7)];
  assert.throws(() => post(d, request(19, 0, values[18][0])));
});
test("One coupon use, split accounting and journal parity", () => {
  const d = make();
  post(d, request(25, 0, values[24][0]));
  post(d, request(25, 1, values[24][1]));
  const s = buy(d, { method: "Split", cash: 400, coupon: "TEN" });
  assert.equal(s.total, 832.5);
  assert.throws(() => buy(d, { coupon: "TEN" }));
  assert.equal(sum(d.reg[19].map((y) => y.v[2] - y.v[3])), 0);
});
test("B2B buy does not reduce own inventory, receive once", () => {
  const d = make();
  d.owner = true;
  buy(d, { channel: "Owner trade", cart: { [h]: 10 } });
  assert.equal(balance(d, h, z).v[5], 80);
  receive(d, d.reg[9][0], 10);
  assert.equal(balance(d, h, z).v[5], 90);
  assert.throws(() => receive(d, d.reg[9][0], 10));
});
test("Service block prevents dispatch", () => {
  const d = make();
  execute(d, 23, d.reg[23][0].id, "Service hold");
  assert.throws(() => post(d, request(22, 0, values[21][0])));
});
import { extra, operations } from "./operations.js";
test("Voucher, void, reversal and duplicate void guard", () => {
  const d = make(),
    opening = d.points;
  extra(d, 17, z, "Create voucher", ["GIFT", 100, b]);
  const s = buy(d, { coupon: "GIFT" });
  assert.equal(s.total, 825);
  assert.throws(() => buy(d, { coupon: "GIFT" }));
  extra(d, 13, z, "Void receipt", [s.id, "Test"]);
  assert.equal(balance(d, h, z).v[5], 80);
  assert.equal(d.points, opening);
  assert.equal(d.events[1].result, "Available");
  assert.throws(() => extra(d, 13, z, "Void receipt", [s.id, "Test"]));
});
test("Temporary scoped permission respects expiry, deny and ownership", () => {
  const d = make();
  post(d, request(3, 0, values[2][0]));
  assert.equal(visible(d, "tester", 7), false);
  extra(d, 4, z, "Temporary permission", ["Cashier", 7, "View", b]);
  assert.equal(visible(d, "tester", 7), true);
  d.reg[4][0].until = day(-1);
  assert.equal(visible(d, "tester", 7), false);
  d.reg[4][0].until = b;
  d.reg[4][0].v[4] = "Deny";
  assert.equal(visible(d, "tester", 7), false);
  assert.throws(() =>
    extra(d, 4, z, "Temporary permission", ["Cashier", 15, "View", b]),
  );
});
test("Closure and cross-outlet transfer", () => {
  const d = make();
  extra(d, 2, z, "Transfer between branches", [h, "Kandy", 5]);
  assert.equal(balance(d, h, z).v[5], 75);
  extra(d, 2, z, "Holiday override", [z, a, "Holiday"]);
  assert.throws(() => buy(d));
});
test("Company subscription and owner expiry", () => {
  const d = make();
  d.owner = true;
  d.ownerExpiry = day(-1);
  assert.equal(privateAccess(d), false);
  d.reg[1][0].v[4] = day(-1);
  assert.throws(() => resolve({ tenants: [d] }, "admin.LR", "LR"));
});
test("All operation forms have a handler", () => {
  console.log(operations.flat().length + " operation forms");
  for (const spec of operations.flat())
    assert.ok(
      [...extra.toString().matchAll(/case ["']([^"']+)["']:/g)].some(
        (match) => match[1] === spec.split("|")[0],
      ),
      spec,
    );
});
import { examples } from "./fixtures.mjs";
const fixture = examples();
for (const [i, group] of operations.entries())
  for (const [j, spec] of group.entries())
    test("M" + (i + 1) + " operation " + spec.split("|")[0], () => {
      const d = structuredClone(fixture.d),
        input = fixture.inputs[i][j];
      if (i === 12 && j === 1)
        extra(d, 13, z, "Offline allocation", fixture.inputs[12][0]);
      assert.equal(input.length, spec.split("|")[1].split(",").length);
      const result = extra(d, i + 1, z, spec.split("|")[0], input);
      assert.ok(result && !String(result).includes("NaN"));
      assert.deepEqual(d.events[0].values, input);
      assert.equal(d.events[0].m, i + 1);
      assert.equal(d.events[0].result, result);
    });
import { sampleSupplier, placeTrade, syncTrade, suppliers } from "./trade.js";
import { partnerRows, decideOverride, checkGrant } from "./engine.js";
test("P00-01 retailer may buy but not sell wholesale, expired member removed", () => {
  const d = make();
  d.channels = ["B2C", "B2B Buy"];
  d.owner = true;
  assert.equal(visible(d, "owner", 11), false);
  assert.throws(() => post(d, request(11, 0, values[10][0])));
  assert.equal(visible(d, "owner", 15), true);
  post(d, request(3, 0, values[2][0]));
  d.reg[3][0].v[4] = day(-1);
  assert.equal(visible(d, "tester", 13), false);
});
test("P00-02 receipt uses original carton size and holds excess bill", () => {
  const d = make();
  extra(d, 6, z, "Pack conversion", [h, 20, 8]);
  post(d, request(9, 0, values[8][0]));
  const po = d.reg[9][0];
  extra(d, 6, z, "Pack conversion", [h, 12, 1]);
  receive(d, po, 8);
  assert.equal(balance(d, h, z).v[5], 240);
  assert.equal(po.v[2] - po.v[3], 2);
  post(d, request(9, 1, ["R9", po.grn, "B1", "300"]));
  assert.deepEqual(po.v.slice(4), [0, 60]);
});
test("P00-03 single release, last-unit conflict and checkout retry", () => {
  const d = make();
  move(d, h, z, -79, "adjust");
  move(d, h, z, 0, "reserve", 1);
  const hold = { id: "h", branch: z, web: true, cart: { [h]: 1 }, until: 1 };
  d.holds.push(hold);
  assert.throws(() => buy(d));
  release(d, hold);
  release(d, hold);
  const s = buy(d, { token: "one" });
  assert.equal(buy(d, { token: "one" }).id, s.id);
  assert.equal(d.sales.length, 1);
  assert.equal(balance(d, h, z).v[5], 0);
});
test("P00-04 owner verification applies to supplier feeds and visit", () => {
  const d = make(),
    root = { tenants: [d, sampleSupplier()] };
  assert.equal(suppliers(root, d).length, 0);
  d.owner = true;
  for (const id of ["", "customer", "admin"])
    assert.equal(visible(d, id, 15), false);
  assert.equal(suppliers(root, d).length, 1);
  d.reg[1][0].v[2] = "Pending";
  assert.equal(suppliers(root, d).length, 0);
});
test("P00-05 one multi-line sale per PO and dispatch before receipt", () => {
  const d = make(),
    s = sampleSupplier(),
    root = { tenants: [d, s] };
  d.owner = true;
  const send = () =>
    placeTrade(
      root,
      d,
      s.key,
      {
        channel: "Owner trade",
        cart: { [h]: 10, "CIN-02": 12 },
        b: z,
        method: "Purchase order",
        client: d.name,
      },
      "same",
    );
  const order = send(),
    po = d.reg[9][0],
    so = s.reg[11][0];
  assert.equal(send().id, order.id);
  assert.equal(so.v[0], po.v[0]);
  assert.equal(s.reg[11].length, 1);
  assert.equal(po.lines[0].cost, undefined);
  assert.equal(balance(s, h, z).v[5], 290);
  assert.throws(() => receive(d, po, 22));
  execute(s, 11, so.id, "Dispatch");
  syncTrade(root, s);
  syncTrade(root, s);
  assert.equal(po.shipping, "Dispatched");
  receive(d, po, 22);
  assert.equal(balance(d, h, z).v[5], 90);
  assert.equal(balance(d, "CIN-02", z).v[5], 47);
  assert.throws(() => receive(d, po, 22));
  assert.throws(() => execute(s, 11, so.id, "Dispatch"));
});
test("P00-06 partial payment and receivables agree", () => {
  const d = make();
  post(d, request(12, 0, ["Client", h, "4", "12000", "Collect"]));
  post(d, request(12, 1, ["R12", "REF", "30000", a]));
  assert.equal(d.reg[12][0].v[4], 18000);
  assert.equal(d.reg[20][0].v[2], 30000);
  assert.equal(
    sum(
      d.reg[19]
        .filter((x) => x.v[1] === "Receivables")
        .map((x) => x.v[2] - x.v[3]),
    ),
    18000,
  );
});
test("P00-07 one credit and refund, proportional loyalty and quarantine", () => {
  const d = make();
  const s = buy(d, { cart: { [h]: 2 } });
  post(d, request(26, 0, [s.id, h, "1", "Damage", "Photo"]));
  const confirm = () =>
    post(d, request(26, 1, ["R26", "Damaged", "Quarantine", "925"]));
  confirm();
  assert.throws(confirm);
  assert.equal(s.reversed, 9);
  assert.equal(balance(d, h, z).v[5], 78);
  assert.equal(d.reg[20].filter((x) => x.credit).length, 1);
});
test("P00-08 QC release updates the public offer once", () => {
  const d = make(),
    r = d.reg[18][0],
    offer = d.reg[14].find((x) => x.sku === h);
  assert.equal(offer.v[3], 80);
  execute(d, 18, r.id, "Release batch");
  assert.equal(offer.v[3], 174);
  assert.throws(() => execute(d, 18, r.id, "Release batch"));
});
test("P00-09 maintenance on assigned vehicle requires recorded reassignment", () => {
  const d = make();
  post(d, request(22, 0, values[21][0]));
  execute(d, 23, d.reg[23][0].id, "Service hold");
  const deliver = () => post(d, request(22, 1, values[21][1]));
  assert.throws(deliver);
  post(d, request(23, 0, values[22][0]));
  const route = d.reg[22][0];
  execute(d, 22, route.id, "Reassign vehicle", "ABC");
  deliver();
  assert.equal(route.assignments[0].from, "V-42");
});
test("P00-10 franchise membership limited to own statement", () => {
  const d = make();
  post(d, request(24, 0, values[23][0]));
  post(d, request(3, 0, ["alice", "LR", "Partner", "Franchise", z]));
  const actor = d.reg[3][0];
  assert.equal(partnerRows(d, actor).length, 1);
  for (const m of [16, 27, 28]) assert.equal(visible(d, "alice", m), false);
  actor.v[5] = "Revoked";
  assert.deepEqual(partnerRows(d, actor), []);
});
test("P00-11 consent withdrawn and existing order retained", () => {
  const d = make();
  const s = buy(d);
  post(d, request(25, 0, values[24][0]));
  const promo = d.reg[25][0];
  execute(d, 25, promo.id, "Preview delivery");
  assert.equal(promo.audience.length, 1);
  execute(d, 16, d.reg[16][0].id, "Withdraw consent");
  execute(d, 25, promo.id, "Preview delivery");
  assert.deepEqual(promo.audience, []);
  assert.equal(d.sales[0].id, s.id);
});
test("P00-12 trace an over-limit rejection and narrower approval", () => {
  const d = make();
  const run = (n) =>
    decideOverride(
      d,
      request(30, 0, ["Discount ceiling", z, String(n), a, "Limit"]),
      "Manager",
    );
  assert.equal(run(8), false);
  assert.equal(run(3), true);
  assert.equal(d.reg[29][1].v[4], "Denied");
  assert.throws(() => buy(d, { discount: 4 }));
  buy(d, { discount: 3 });
});
test("Support grant denial is logged without copying reason", () => {
  const d = make();
  post(d, request(29, 1, values[28][1]));
  const grant = d.reg[29][0];
  grant.until = 1;
  assert.equal(checkGrant(d, grant.id), "Access denied");
  assert.equal(d.reg[29][0].v[4], "Denied");
});
import { issue, settle } from "./billing.js";
import { report } from "./reports.js";
test("SaaS billing refuses duplicate period and duplicate settlement", () => {
  const d = make(),
    fields = { start: a, end: day(90), due: b, amount: 3000 };
  const id = issue(d, fields);
  assert.throws(() => issue(d, fields));
  settle(d, id, "Paid");
  assert.equal(d.reg[1][0].v[4], fields.end);
  assert.throws(() => settle(d, id, "Paid"));
  assert.equal(d.sales.length, 0);
});
test("Delivery fee, pickup waiver and checkout conversion", () => {
  const d = make();
  extra(d, 14, z, "Delivery rule", ["West", 500, 100]);
  post(d, request(14, 1, values[13][1]));
  const web = { channel: "Retail store" };
  assert.equal(buy(d, web).total, 1025);
  assert.equal(buy(d, { ...web, slot: "R14B" }).total, 925);
  assert.equal(report(d, 14, 0, z, a, b)[0][1], 100);
});
test("Coupon gross margin and paused campaign", () => {
  const d = make();
  post(d, request(25, 0, values[24][0]));
  post(d, request(25, 1, values[24][1]));
  const promo = d.reg[25][1];
  execute(d, 25, promo.id, "Pause");
  assert.throws(() => buy(d, { coupon: "TEN" }));
  execute(d, 25, promo.id, "Activate");
  buy(d, { coupon: "TEN" });
  assert.equal(report(d, 25, 2, z, a, b)[0][1], 222.5);
});
test("All 91 report datasets render finite values for active and empty outlets", () => {
  let total = 0;
  for (const [i, m] of catalog.entries())
    for (const [j] of m[8].split(", ").entries()) {
      for (const scope of ["All branches", z, "Kandy"])
        for (const pair of report(fixture.d, i + 1, j, scope, day(-30), a)) {
          assert.ok(
            pair[1] === "N/A" || Number.isFinite(pair[1]),
            JSON.stringify({ i, j, pair }),
          );
        }
      total++;
    }
  assert.equal(total, 91);
});
