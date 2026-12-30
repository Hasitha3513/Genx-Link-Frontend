import { describe, it, expect, afterAll, beforeAll } from "vitest";
import "fake-indexeddb/auto";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { readFileSync } from "node:fs";
import {
  templates,
  applyModel,
  provision,
  register,
  allowedChannels,
  blocks,
} from "../src/ecosystem/model";
import {
  eligible,
  actorFor,
  permits,
  verify,
  credential,
  startSession,
  platform,
  parseLogin,
} from "../src/identity/login";
import { prefs } from "../src/experience/preferences";
import { make, day, add, branches, post } from "../engine";
import { visible } from "../store";
globalThis.catalog = readFileSync("modules.txt", "utf8")
  .trim()
  .split("\n")
  .map((x) => x.split("|"));
const raw = {
  name: "Demo Market",
  key: "DM",
  reg: "DEMO11",
  sector: "Retailer",
  template: "Retail Shop",
  contact: "Owner",
  industry: "Grocery",
  locations: "Central,South",
  warehouses: "Main,Reserve",
  terminals: 2,
  seats: 5,
  plan: "Starter",
  accounting: "Cash",
  expiry: day(60),
  owner: "Hasitha3513",
  admin: "manager",
  ownerPass: "Temporary01",
  adminPass: "Temporary02",
};
const mock = setupServer(
  http.get("https://genex.invalid/catalog/:key", ({ params }) => {
    const d = make();
    return params.key === d.key
      ? HttpResponse.json(
          d.reg[14]
            .filter((x) => x.v[5] === "Published")
            .map((x) => ({ name: x.v[0], price: x.v[2], quantity: x.v[3] })),
        )
      : new HttpResponse(null, { status: 404 });
  }),
);
beforeAll(() => mock.listen({ onUnhandledRequest: "error" }));
afterAll(() => mock.close());
it("mock retail contract excludes cost and private terms", async () => {
  const r = await fetch("https://genex.invalid/catalog/LR");
  expect(Object.keys((await r.json())[0])).toEqual([
    "name",
    "price",
    "quantity",
  ]);
  expect((await fetch("https://genex.invalid/catalog/UNKNOWN")).status).toBe(
    404,
  );
});
it.each(Object.keys(templates))(
  "configures %s without dropping module records",
  (key) => {
    const d = make(),
      old = structuredClone(d.reg[7]),
      [kind, channels, hidden] = templates[key];
    applyModel(d, kind, channels, hidden);
    expect(d.reg[7]).toEqual(old);
    expect(d.channels).toEqual(channels);
    expect(d.reg[1]).toBeDefined();
    expect(d.hidden).toEqual(expect.arrayContaining(blocks(channels)));
  },
);
it("rejects unauthorized government links and empty ecosystems", () => {
  const d = make();
  expect(() => applyModel(d, "Retailer", ["G2B"], [])).toThrow();
  expect(() => applyModel(d, "Manufacturer", [], [])).toThrow();
  expect(allowedChannels("Individual")).toEqual(["C2C", "C2B"]);
});
it("checks package seats and branch limits", async () => {
  for (const extra of [
    { seats: 11 },
    { terminals: 4 },
    { locations: "A,B,C" },
    { locations: "One,one" },
    { admin: "HASITHA3513" },
  ])
    await expect(
      provision({ ...raw, ...extra }, ["B2C"], []),
    ).rejects.toThrow();
});
it("provisions, denies default password, enforces reset and opens tenant by suffix", async () => {
  const root: any = { tenants: [make()], current: "LR", user: "admin" };
  const d = await provision(raw, ["B2C", "B2B Buy"], []);
  register(root, d);
  expect(() => register(root, d)).toThrow();
  expect(branches(d)).toEqual(["Central", "South"]);
  expect(d.warehouses).toHaveLength(2);
  expect(JSON.stringify(root)).not.toContain(raw.ownerPass);
  await expect(verify(root, "Hasitha3513.DM", "DM")).rejects.toThrow();
  await expect(verify(root, "Hasitha3513.LR", raw.ownerPass)).rejects.toThrow();
  const session = await verify(root, "Hasitha3513.dm", raw.ownerPass);
  expect(() => startSession(root, session)).toThrow();
  startSession(root, session, await credential("Custom007", false));
  expect(root.current).toBe("DM");
  expect(visible(d, root.user, 15)).toBe(true);
  expect(visible(d, root.user, 11)).toBe(false);
  expect(platform(d, actorFor(d, root.user))).toBe(false);
  await expect(verify(root, "Hasitha3513.DM", raw.ownerPass)).rejects.toThrow();
  expect((await verify(root, "Hasitha3513.DM", "Custom007")).first).toBe(false);
  const admin = await verify(root, "manager.DM", raw.adminPass);
  startSession(root, admin, await credential("Admin009", false));
  expect(visible(d, "manager", 15)).toBe(false);
  d.status = "Suspended";
  await expect(verify(root, "manager.DM", "Admin009")).rejects.toThrow();
  d.status = "Active";
  d.reg[1][0].v[4] = day(-1);
  await expect(verify(root, "manager.DM", "Admin009")).rejects.toThrow();
});
it("rejects invalid usernames", () => {
  for (const k of ["owner", "user@.LR", "aa.bb.cc", "test."])
    expect(() => parseLogin(k)).toThrow();
});
it("restricts decisions by actor, channel, branch, expiry, amount and denial", () => {
  const d: any = make(),
    a = add(
      d,
      3,
      ["staff.LR", "Colombo", "Cashier", "", day(5), "Active"],
      "Colombo",
    );
  const rule = {
    subject: "staff.LR",
    module: 13,
    branch: "Colombo",
    action: "Create",
    effect: "Allow",
    channel: "B2C",
    until: day(2),
    limit: 100,
  };
  d.accessRules = [rule];
  const test = (amount = 99, b = "Colombo") =>
    permits(d, a, 13, "Create", b, false, amount);
  expect(test()).toBe(true);
  expect(test(101)).toBe(false);
  expect(test(10, "Kandy")).toBe(false);
  d.accessRules.push({ ...rule, effect: "Deny" });
  expect(test()).toBe(false);
  d.accessRules = [{ ...rule, until: day(-1) }];
  expect(test()).toBe(false);
  d.accessRules = [{ ...rule, channel: "G2B" }];
  expect(test()).toBe(false);
  d.accessRules = [{ ...rule, action: "View", module: 15 }];
  expect(visible(d, "staff", 15)).toBe(false);
});
it.each(["Driver", "Supplier", "Franchise"])(
  "%s cannot enter the employee ERP",
  (role) => {
    const d = make();
    add(d, 3, ["member.LR", "Colombo", role, "", day(5), "Active"], "Colombo");
    for (let m = 1; m <= 30; m++) expect(visible(d, "member", m)).toBe(false);
  },
);
it("keeps preferences in separate tenant IndexedDB stores", async () => {
  const a = await prefs("AA"),
    b = await prefs("BB");
  await a.put("preferences", { lang: "si" }, "admin");
  expect(await b.get("preferences", "admin")).toBeUndefined();
  expect((await a.get("preferences", "admin")).lang).toBe("si");
  a.close();
  b.close();
});
