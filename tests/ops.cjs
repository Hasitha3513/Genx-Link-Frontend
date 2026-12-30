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
const catalog = (global.catalog = JSON.parse(read("catalog.js").slice(14, -1)));
let loc;
(async () => {
  const { examples } = await import("../fixtures.mjs");
  const { d: db, inputs } = examples();
  w.localStorage.setItem(
    "genex.commerce.v2",
    JSON.stringify({ current: "LR", user: "owner", tenants: [db], rev: 0 }),
  );
  w.eval(read("catalog.js") + "\n" + read("app.js"));
  await new Promise((r) => setTimeout(r, 175));
  let count = 0;
  for (let i = 0; i < 30; i++) {
    await hit("Modules");
    await hit(d.querySelectorAll(".module")[i]);
    let el = d.querySelector('[aria-label="Simulated role"]');
    await change(el, el.options[1].value);
    await hit("Operations");
    for (const [j, values] of inputs[i].entries()) {
      const b = d.querySelectorAll(".body section .row:first-of-type button")[
        j
      ];
      loc = [i + 1, b.textContent];
      await hit(b);
      const form = d.querySelector(".body section form");
      values.forEach((v, k) => {
        form.elements["f" + k].value = v;
      });
      assert(form.checkValidity());
      await hit(form.querySelector("button"));
      let event = JSON.parse(w.localStorage.getItem("genex.commerce.v2"))
        .tenants[0].events[0];
      assert.deepEqual(event.values, values);
      assert.equal(event.title, loc[1]);
      assert.equal(event.m, i + 1);
      count++;
    }
  }
  console.log("Submitted and verified", count, "operations");
  w.close();
})().catch((e) => {
  console.log(loc, e);
  process.exit(1);
});
