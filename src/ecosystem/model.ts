import { make, day, log, check, add } from "../../engine.js";
import { credential, loginPattern } from "../identity/login.ts";
import { z } from "zod";
export const channels = [
  "B2C",
  "D2C",
  "B2B Buy",
  "B2B Sell",
  "C2C",
  "C2B",
  "B2G",
  "G2C",
  "G2B",
];
export const templates: Record<string, [string, string[], number[]]> = {
  "Retail Shop": ["Retailer", ["B2C", "B2B Buy"], [11, 18, 24]],
  "Wholesale Business": [
    "Wholesaler",
    ["B2B Buy", "B2B Sell"],
    [13, 14, 17, 18],
  ],
  Supermarket: ["Retailer", ["B2C", "B2B Buy"], [11, 18]],
  Pharmacy: ["Retailer", ["B2C", "B2B Buy"], [11, 18, 24]],
  "Hardware Store": ["Retailer", ["B2C", "B2B Buy", "B2B Sell"], [18]],
  "Clothing Store": ["Retailer", ["B2C", "D2C", "B2B Buy"], [11, 23]],
  "Electronics Store": ["Retailer", ["B2C", "B2B Buy"], [11, 18]],
  "Manufacturing Company": [
    "Manufacturer",
    ["D2C", "B2B Sell", "B2B Buy", "B2G"],
    [13],
  ],
  "Import & Export Company": [
    "Importer",
    ["B2B Sell", "B2B Buy", "B2G"],
    [13, 14, 18],
  ],
  "Distribution Company": ["Distributor", ["B2B Buy", "B2B Sell", "B2C"], [18]],
  Restaurant: ["Service provider", ["B2C", "B2B Buy"], [11, 24]],
  "Service Business": ["Service provider", ["B2C", "C2B", "B2G"], [11, 15, 18]],
  "Multi-branch Enterprise": ["Retailer", ["B2C", "B2B Sell", "B2B Buy"], []],
  "Custom Business": ["Retailer", ["B2C"], []],
};
export const sectors = [
  "Retailer",
  "Wholesaler",
  "Manufacturer",
  "Distributor",
  "Importer",
  "Service provider",
  "Individual",
  "Government agency",
];
export const plans = {
  Starter: [2, 3, 10],
  Growth: [10, 25, 100],
  Enterprise: [100, 500, 5000],
} as const;
export const allowedChannels = (sector: string) =>
  sector === "Government agency"
    ? ["G2C", "G2B", "B2G"]
    : sector === "Individual"
      ? ["C2C", "C2B"]
      : channels.slice(0, 4).concat(["C2B", "B2G"]);
export const core = [1, 2, 3, 4, 5, 29, 30];
export const blocks = (c: string[]) => [
  ...(!c.includes("B2B Sell") ? [11] : []),
  ...(!c.some((x) => x.startsWith("B2B ")) ? [15] : []),
  ...(!c.some((x) => ["B2C", "D2C"].includes(x)) ? [14] : []),
];
export function applyModel(
  d: any,
  sector: string,
  c: string[],
  hidden: number[],
) {
  check(
    c.length && c.every((x) => allowedChannels(sector).includes(x)),
    "Choose a supported channel for the business type",
  );
  d.sector = sector;
  d.channels = [...new Set(c)];
  d.hidden = [
    ...new Set([...hidden.filter((m) => !core.includes(m)), ...blocks(c)]),
  ];
  for (const row of d.reg[5]) if (row.v[4] === "Approved") row.v[5] = "No";
  for (const ch of d.channels) {
    const [model, dir = "Sell"] = ch.split(" ");
    const r = d.reg[5].find(
      (r: any) => r.v[2] === model && r.v[3] === dir && r.v[4] === "Approved",
    );
    if (r) {
      r.v[5] = "Yes";
      r.v[1] = sector;
    } else add(d, 5, [d.name, sector, model, dir, "Approved", "Yes"]);
  }
  log(d, "Owner", "Ecosystem updated", d.channels.join(", "));
}
export const splitNames = (s: string) =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
const name = z.string().trim().min(1).max(100);
const schema = z.object({
  name,
  reg: name,
  key: z
    .string()
    .trim()
    .regex(/^[A-Za-z][A-Za-z0-9]{1,14}$/)
    .transform((s) => s.toUpperCase()),
  owner: z.string().trim().regex(loginPattern),
  admin: z.string().trim().regex(loginPattern),
  industry: name,
  locations: name,
  warehouses: name,
  terminals: z.coerce.number().int().nonnegative(),
  seats: z.coerce.number().int().min(2),
  plan: z.enum(["Starter", "Growth", "Enterprise"]),
  accounting: name,
  template: name,
  sector: name,
  contact: name,
  expiry: name,
});
export async function provision(
  raw: any,
  channels: string[],
  hidden: number[],
) {
  const parsed = schema.safeParse(raw);
  if (!parsed.success)
    throw Error(
      "Check " + parsed.error.issues.map((x) => x.path.join(" ")).join(", "),
    );
  const f = parsed.data,
    [limit, tills, users] = plans[f.plan],
    locations = splitNames(f.locations),
    warehouses = splitNames(f.warehouses);
  check(
    f.expiry >= day() && templates[f.template] && sectors.includes(f.sector),
    "Check expiry or business template",
  );
  check(
    f.owner.toLowerCase() !== f.admin.toLowerCase() &&
      raw.ownerPass !== raw.adminPass,
    "Choose distinct owner and admin names and passwords",
  );
  for (const list of [locations, warehouses])
    check(
      list.length &&
        new Set(list.map((x) => x.toLowerCase())).size === list.length &&
        list.every(
          (k) =>
            ![
              "All branches",
              "*",
              "__proto__",
              "constructor",
              "prototype",
            ].includes(k),
        ),
      "Use unique branch and warehouse names",
    );
  check(
    locations.length <= limit && f.terminals <= tills && f.seats <= users,
    "Configuration exceeds the selected package",
  );
  check(
    hidden.includes(13) || f.terminals > 0,
    "Enable a terminal or hide POS",
  );
  const d: any = make(f.name, f.key, false);
  d.managed = true;
  d.profile = {
    registration: f.reg,
    industry: f.industry,
    template: f.template,
    contact: f.contact,
    accounting: f.accounting,
  };
  d.limits = { terminals: f.terminals, seats: f.seats, branches: limit };
  d.warehouses = warehouses;
  d.reg[2] = [];
  d.reg[3] = [];
  d.reg[1][0].v.splice(3, 2, f.plan, f.expiry);
  for (const [i, b] of locations.entries())
    add(d, 2, [b, f.admin, "Local", 0, "08:00 – 20:00", "Open"], b, {
      warehouse: warehouses[i % warehouses.length],
    });
  for (const [u, p, role] of [
    [f.owner, raw.ownerPass, "Owner"],
    [f.admin, raw.adminPass, "Company admin"],
  ])
    add(d, 3, [u + "." + f.key, "All", role, "New", f.expiry, "Active"], "*", {
      credential: await credential(p),
    });
  applyModel(d, f.sector, channels, hidden);
  log(d, "Platform", "Company registered", d.key);
  return d;
}
export function register(root: any, d: any) {
  const norm = (x: string) => x?.trim().toLowerCase();
  check(
    !root.tenants.some(
      (t: any) =>
        t.key === d.key ||
        norm(t.name) === norm(d.name) ||
        norm(t.profile.registration) === norm(d.profile.registration),
    ),
    "Company name, code and registration must be unique",
  );
  root.tenants.push(d);
}
