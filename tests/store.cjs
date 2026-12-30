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
  url: "https://example.org/?store=LR",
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
global.catalog = JSON.parse(read("catalog.js").slice(14, -1));
(async () => {
  const { read: initial } = await import("../store.js");
  global.localStorage = w.localStorage;
  const state = initial();
  state.user = "";
  w.localStorage.setItem("genex.commerce.v2", JSON.stringify(state));
  w.eval(read("catalog.js") + "\n" + read("app.js"));
  const catalog = JSON.parse(read("catalog.js").slice(14, -1));
  let loc = "",
    ops = 0;
  await new Promise((r) => setTimeout(r, 175));
  assert(!sel("Modules") && !sel("Owner trade") && !sel("Exit preview"));
  await hit("Add");
  await hit("Place demo order");
  assert(d.body.textContent.includes("GX-"));
  console.log("Standalone shop checkout passed");
  w.close();
})().catch((e) => {
  console.log(e, d.body.textContent.slice(0, 360));
  process.exit(1);
});
