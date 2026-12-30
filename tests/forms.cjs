const { JSDOM, VirtualConsole } = require("jsdom"),
  fs = require("fs"),
  assert = require("node:assert/strict");
let errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", (e) => errors.push(e));
virtualConsole.on("error", (e) => errors.push(e));
const dom = new JSDOM('<div id="root"></div>', {
  pretendToBeVisual: true,
  runScripts: "outside-only",
  url: "https://example.org/",
  virtualConsole,
});
const w = dom.window,
  d = w.document;
Object.assign(w, {
  TextEncoder,
  TextDecoder,
  Request,
  Response,
  Headers,
  fetch,
  matchMedia: () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  }),
  ResizeObserver: class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
  MessageChannel: undefined,
});
Object.defineProperty(w, "crypto", { value: crypto });
w.scrollTo = () => {};
w.structuredClone = structuredClone;
const wait = () => new Promise((r) => setTimeout(r, 18));
const bs = () => Array.from(d.querySelectorAll("button"));
const sel = (s) => bs().find((x) => x.textContent.trim() === s);
async function hit(b) {
  const x = typeof b === "string" ? sel(b) : b;
  assert(x && !x.disabled, typeof b === "string" ? b : b?.textContent);
  x.click();
  await wait();
  if (errors.length) throw errors[0];
  if (d.querySelector("[role=alert]"))
    throw Error(d.querySelector("[role=alert]").textContent);
}
async function change(el, value) {
  el.value = value;
  el.dispatchEvent(new w.Event("change", { bubbles: true }));
  await wait();
}
const read = (p) => fs.readFileSync("dist/" + p, "utf8");
w.eval(read("catalog.js") + "\n" + read("app.js"));
const catalog = JSON.parse(read("catalog.js").slice(14, -1));
let loc = "";
(async () => {
  await new Promise((r) => setTimeout(r, 175));
  await hit("Access preview");
  await hit("Verified business owner");
  const day = (n = 0) =>
    new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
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

  const db = () =>
    JSON.parse(w.localStorage.getItem("genex.commerce.v2")).tenants[0];
  const setRole = async (n) => {
    const r = d.querySelector('[aria-label="Simulated role"]');
    await change(r, r.options[n].value);
  };
  const openModule = async (i) => {
    await hit("Modules");
    await hit(d.querySelectorAll(".module")[i - 1]);
  };
  await hit("Point of sale");
  await change(
    [...d.querySelectorAll("select")].find((s) =>
      s.textContent.includes("Guest"),
    ),
    "S. Perera",
  );
  await hit("Add");
  await hit("Complete demo sale");
  const sale = db().sales[0];
  for (let m = 1; m <= 30; m++) {
    await openModule(m);
    for (let f = 0; f < 2; f++) {
      if (m === 13 && !f) continue;
      loc = [m, f];
      let vals = values[m - 1][f];
      if (m === 8 && f) vals[0] = db().reg[8][0].v[0];
      if (m === 9 && f) {
        await hit("Register");
        await hit(
          [...d.querySelectorAll("tbody button")].find(
            (x) => x.textContent === "Open",
          ),
        );
        await hit("Receive goods");
        d.querySelector("form input[name=value]").value = "8";
        await hit("Confirm");
        vals[0] = db().reg[9][0].v[0];
        vals[1] = db().reg[9][0].grn;
      }
      if ([11, 12, 18, 26, 28].includes(m) && f) vals[0] = db().reg[m][0].v[0];
      if (m === 13 && f) vals[0] = db().shifts.Colombo.id;
      if (m === 19 && f) vals[0] = db().reg[19][0].v[0];
      if (m === 17 && f) vals[1] = sale.id;
      if (m === 26 && !f) {
        vals[0] = sale.id;
        vals[1] = sale.lines[0].sku;
      }
      if (m === 30 && f) {
        await hit("Settings");
        await hit("Save preferences");
        vals[0] = db().history[0].id;
      }
      await setRole(0);
      await hit(f ? "Form B" : "Form A");
      const form = d.querySelector("form");
      for (let [j, x] of [...form.querySelectorAll("input,select")].entries()) {
        x.value = vals[j];
        assert(
          x.checkValidity(),
          x.name + " " + vals[j] + " " + x.outerHTML.slice(0, 300),
        );
      }
      await hit("Submit for review");
      assert(!sel("Approve"));
      await setRole(1);
      await hit("Approve");
      assert.equal(db().items[0].status, "Approved");
    }
  }
  await openModule(13);
  await hit("Form A");
  for (const [j, x] of [...d.querySelectorAll("form input")].entries())
    x.value = values[12][0][j];
  await hit("Submit for review");
  await setRole(1);
  await hit("Approve");
  console.log("UI approvals passed", db().items.length);
  w.close();
})().catch((e) => {
  console.log(loc, d.querySelector("main")?.textContent.slice(-300));
  console.error(e);
  process.exit(1);
});
