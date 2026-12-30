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
  for (let i = 0; i < 30; i++) {
    loc = i + 1;
    await hit("Modules");
    await hit(d.querySelectorAll(".module")[i]);
    for (const b of d.querySelectorAll(".shortcuts button")) {
      loc = [i + 1, b.textContent];
      await hit(b);
      assert(d.querySelector(".screen h2").textContent === b.textContent);
    }
    for (const t of [
      "Form A",
      "Form B",
      "Review",
      "Operations",
      "Reports",
      "Settings",
      "Access",
      "Specification",
    ]) {
      loc = [i + 1, t];
      await hit(t);
      if (t.startsWith("Form"))
        assert(d.querySelectorAll("form label").length >= 4);
      if (t === "Operations")
        for (const btn of d.querySelectorAll(
          ".body section .row:first-of-type button",
        )) {
          ops++;
          await hit(btn);
          assert(d.querySelector("form label"));
        }
      if (t === "Reports")
        for (const label of catalog[i][8].split(", ")) {
          loc = [i + 1, label];
          await hit(label);
          assert(d.querySelector(".body section h2").textContent === label);
        }
      if (t === "Settings") {
        const el = d.querySelector('[aria-label="Simulated role"]');
        await change(el, el.options[1].value);
        await hit("Save preferences");
      }
    }
  }
  console.log(
    ops,
    "operations, 30 modules, 120 views, 60 forms, 91 report tabs and 30 setting saves passed",
  );
  await hit("Point of sale");
  await hit("Add");
  await hit("Complete demo sale");
  assert(d.body.textContent.includes("GX-"));
  await hit("Overview");
  assert(d.body.textContent.includes("Available units215"));
  await hit("Retail store");
  assert(!d.body.textContent.includes("Owner trade"));
  assert(!d.body.textContent.includes("780"));
  await hit("Add");
  await hit("Reserve");
  await hit("Resume");
  await hit("Place demo order");
  await hit("Exit preview");
  await hit("Owner trade");
  await hit("Add");
  await hit("Place purchase order");
  await hit("Access preview");
  await hit("Company admin");
  assert(!sel("Owner trade"));
  await hit("Modules");
  await hit(d.querySelectorAll(".module")[14]);
  assert(!sel("Register"));
  console.log("POS, web reservation, B2B PO and owner-only gate passed");
  w.close();
})().catch((e) => {
  console.log(
    loc,
    errors.slice(0, 1),
    d.querySelector("main")?.textContent.slice(0, 320),
  );
  console.error(e);
  process.exit(1);
});
