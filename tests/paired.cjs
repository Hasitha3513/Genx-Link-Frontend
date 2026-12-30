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
let loc = "",
  ops = 0;
(async () => {
  await new Promise((r) => setTimeout(r, 175));
  await hit("Access preview");
  await hit("Verified business owner");
  const readDB = () => JSON.parse(w.localStorage.getItem("genex.commerce.v2"));
  const company = async (code) => {
    await hit("Companies");
    await hit(
      bs().find(
        (b) =>
          b.textContent === "Open as owner" &&
          b.closest("tr").textContent.includes(code),
      ),
    );
  };
  const manage = async (m, trade, action) => {
    await hit("Modules");
    await hit(
      Array.from(d.querySelectorAll(".module")).find((b) =>
        b.textContent.startsWith(m),
      ),
    );
    const el = d.querySelector('[aria-label="Simulated role"]');
    await change(el, el.options[1].value);
    await hit(
      bs().find(
        (b) =>
          b.textContent === "Open" &&
          b.closest("tr").textContent.includes(trade),
      ),
    );
    await hit(action);
    await hit("Confirm");
  };
  await hit("Owner trade");
  await hit("Add");
  await hit("Place purchase order");
  let id = readDB().tenants[0].reg[9][0].v[0];
  await company("HILL");
  await manage("M11", id, "Dispatch");
  await hit("Platform sign in");
  await hit("owner.LR");
  await hit("Open ERP");
  await new Promise((r) => setTimeout(r, 100));
  await manage("M09", id, "Receive goods");
  assert.equal(readDB().tenants[0].reg[9][0].v[3], 10);
  console.log("UI linked purchase, dispatch and receipt passed");
  w.close();
})().catch((e) => {
  console.log(e, d.body.textContent.slice(0, 360));
  process.exit(1);
});
