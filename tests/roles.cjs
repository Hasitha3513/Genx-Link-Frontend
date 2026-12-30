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
  url: "https://example.org/?portal=companies",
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
const until = async (fn) => {
  for (let i = 0; i < 100 && !fn(); i++) await wait();
  assert(fn(), d.body.textContent.slice(-320));
};
(async () => {
  await until(() => sel("Sign out"));
  for (const [user, heading] of [
    ["supplier", "Supplier portal"],
    ["driver", "Delivery portal"],
    ["franchise", "Partner statements"],
    ["cashier", "Point of sale"],
  ]) {
    await hit("Sign out");
    await hit(user + ".LR");
    await hit("Open ERP");
    await until(() => d.body.textContent.includes(heading));
    assert(!sel("Companies"));
    assert(!sel("Owner trade"));
    assert(!sel("Owner portal"));
    if (user === "supplier") {
      await hit("Confirm PO");
      assert(!sel("Confirm PO"));
    }
    if (user === "driver") {
      await hit("Record stop");
      d.querySelector("input[name=proof]").value = "DOC";
      await hit("Save stop");
    }
    if (user === "franchise") assert(d.body.textContent.includes("Partner A"));
  }
  await hit("Sign out");
  await hit("admin.LR");
  await hit("Open ERP");
  await until(() => sel("Companies"));
  await hit("Connections");
  assert(d.body.textContent.includes("Channel directory"));
  await hit("Overview");
  await hit(d.querySelector("[aria-label=Preferences]"));
  await change(d.querySelector(".drawer select"), "si");
  assert(d.body.textContent.includes("විකුණුම් සහ තොග"));
  await change(d.querySelector(".drawer select"), "ta");
  assert(d.body.textContent.includes("விற்பனையும் இருப்பும்"));
  console.log(
    "Restricted supplier, driver, franchise and cashier portals, connections and language switching passed",
  );
  w.close();
})().catch((e) => {
  console.error(e, d.body.textContent.slice(-320));
  process.exit(1);
});
