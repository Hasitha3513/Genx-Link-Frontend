import { applyCoverage } from "./billing.js";
import { actorFor, managerRole, permits } from "./src/identity/login.ts";
import { sampleSupplier, syncTrade } from "./trade.js";
import {
  add,
  active,
  make,
  log,
  check,
  release,
  privateAccess,
  allowed,
  branches,
  day,
} from "./engine.js";
const store = "genex.commerce.v2";
function withDemoPortals(root) {
  const d = root.tenants.find((x) => x.key === "LR" && !x.managed);
  if (!d || d.portalVersion) return root;
  d.portalVersion = 1;
  for (const [u, role, employee] of [
    ["supplier", "Supplier", "Hill Tea"],
    ["franchise", "Franchise", "Partner A"],
    ["driver", "Driver", "Kasun"],
    ["cashier", "Cashier", "Amal"],
  ]) {
    if (!actorFor(d, u))
      add(
        d,
        3,
        [u + ".LR", "Colombo", role, "New", day(365), "Active"],
        "Colombo",
        { employee },
      );
  }
  const agreement = d.reg[24].find((x) => x.v[0] === "Partner A");
  if (agreement && !agreement.expiry) agreement.expiry = day(90);
  if (
    !d.reg[22].some((x) => x.v[0] === "DEMO-ROUTE") &&
    d.reg[23].some((x) => x.v[0] === "V-42")
  )
    add(d, 22, ["DEMO-ROUTE", "Kasun", 3, 0, 0, 0], "Colombo", {
      vehicle: "V-42",
      due: day(1),
    });
  return root;
}
export function read() {
  const raw = localStorage.getItem(store);
  if (raw) {
    const root = JSON.parse(raw);
    root.tenants.forEach(applyCoverage);
    if (!root.tenants.some((t) => t.key === "HILL" || t.name === "Hill Tea"))
      root.tenants.push(sampleSupplier());
    return withDemoPortals(root);
  }
  const d = make(
    "Lanka Retail",
    "LR",
    true,
    JSON.parse(localStorage.getItem("genex.p00.v1") || "{}"),
  );
  return withDemoPortals({
    tenants: [d, make("Metro Wholesale", "METRO", false), sampleSupplier()],
    current: "LR",
    user: "admin",
    rev: 0,
  });
}
export function resolve(root, login, password) {
  const i = login.lastIndexOf("."),
    code = login.slice(i + 1).toUpperCase(),
    u = login.slice(0, i).toLowerCase();
  const d = root.tenants.find((y) => y.key === code);
  const r = d?.reg[3].find((r) => r.v[0].toLowerCase() === login.toLowerCase());
  check(
    i > 0 &&
      d &&
      !d.managed &&
      !r?.credential &&
      d.status === "Active" &&
      d.reg[1][0].v[4] >= day() &&
      r &&
      r.v[5] === "Active" &&
      r.v[4] >= day() &&
      password === code,
    "Check demo credentials and active membership",
  );
  for (const company of root.tenants) company.owner = false;
  d.owner = r.v[2] === "Owner" && d.reg[1][0].v[2] === "Verified";
  root.current = d.key;
  root.user = u;
  log(d, u, "Demo sign-in", code);
}
export function visible(d, user, m, branch) {
  const actor = actorFor(d, user);
  if (!actor) return false;
  const scope = branch || actor.v[1];
  const gate = (base) => permits(d, actor, m, "View", scope, base);
  if (managerRole(actor)) return gate(true);
  const role = actor.v[2],
    defaultModules = {
      Cashier: [12, 13, 26],
      Buyer: [6, 8, 9, 10],
      Storekeeper: [6, 7, 8, 9],
      Accountant: [12, 19, 20, 27],
      Analyst: [27, 28],
      Dispatcher: [22, 23],
    };
  const grants = d.reg[4].filter(
    (r) =>
      r.v[0] === role &&
      (r.v[1] === String(m) || r.v[1] === catalog[m - 1][0]) &&
      (!r.until || r.until >= day()) &&
      (r.branch === "*" || r.branch === actor.v[1]),
  );
  if (grants.some((r) => r.v[4] === "Deny")) return false;
  return gate(
    (defaultModules[role] || []).includes(m) ||
      grants.some((r) => r.v[4] === "Allow"),
  );
}
export function commit(base, fn, action, key = base.current) {
  const cur = localStorage.getItem(store);
  check(
    !cur || JSON.parse(cur).rev === base.rev,
    "Newer changes exist. Reload before saving.",
  );
  const root = structuredClone(base),
    d = root.tenants.find((x) => x.key === key);
  const result = fn(d, root);
  syncTrade(root, d);
  if (action) log(d, base.user, action, d.key);
  root.rev++;
  localStorage.setItem(store, JSON.stringify(root));
  return { root, result };
}
