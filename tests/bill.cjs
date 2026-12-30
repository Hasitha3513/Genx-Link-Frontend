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
const catalog = JSON.parse(read("catalog.js").slice(14, -1));
let loc = "",
  ops = 0;
(async () => {
  await new Promise((r) => setTimeout(r, 200));
  d.querySelector("input[name=amount]").value = "1600";
  await hit("Generate invoice");
  assert(d.body.textContent.includes("SUB-LR-"));
  await hit("Record demo payment");
  assert(!sel("Record demo payment"));
  const f = sel("Create company").closest("form");
  const input = (el, value) => {
    Object.getOwnPropertyDescriptor(
      w.HTMLInputElement.prototype,
      "value",
    ).set.call(el, value);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  for (const [k, v] of Object.entries({
    name: "New Shop",
    key: "R001",
    reg: "R01",
    contact: "Staff",
    industry: "Groceries",
    owner: "Hasitha3513",
    admin: "manager",
    ownerPass: "DemoOne01",
    adminPass: "DemoTwo02",
  }))
    input(f.elements[k], v);
  await hit("Create company");
  const until = async (test) => {
    for (let i = 0; i < 120 && !test(); i++) await wait();
    if (!test()) throw Error(d.body.textContent.slice(-360));
  };
  await until(() => sel("Sign in as Hasitha3513.R001"));
  await hit("Sign in as Hasitha3513.R001");
  input(d.querySelector("input[type=password]"), "DemoOne01");
  await hit("Open ERP");
  await until(() => sel("Change password and enter"));
  for (let el of d.querySelectorAll("input[type=password]"))
    input(el, "Changed123");
  await hit("Change password and enter");
  await until(() => sel("Owner portal"));
  assert(!sel("Companies"));
  await hit("Owner portal");
  assert(d.body.textContent.includes("Branch performance"));
  await hit("Sign out");
  input(d.querySelector("form input"), "manager.R001");
  input(d.querySelector("input[type=password]"), "DemoTwo02");
  await hit("Open ERP");
  await until(() => sel("Change password and enter"));
  for (let el of d.querySelectorAll("input[type=password]"))
    input(el, "NewAdmin123");
  await hit("Change password and enter");
  await until(() => sel("Modules"));
  assert(!sel("Owner portal") && !sel("Owner trade"));
  await hit("Modules");
  assert(!d.body.textContent.includes("Wholesale Management"));
  assert(!sel("Companies"));
  console.log(
    "Billing, tenant registration, first login, admin isolation passed",
  );
  w.close();
})().catch((e) => {
  console.log(e, d.body.textContent.slice(0, 360), errors.slice(0, 1));
  process.exit(1);
});
