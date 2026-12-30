import { day, check, log, branches } from "../../engine.js";
export type Credential = { salt: string; hash: string; mustChange: boolean };
export type Member = {
  v: any[];
  id: string;
  branch: string;
  credential?: Credential;
  employee?: string;
};
export const loginPattern = /^[A-Za-z][A-Za-z0-9_-]{1,39}$/;
export const actorFor = (d: any, user: string): Member | undefined =>
  d.reg[3].find(
    (x: Member) =>
      String(x.v[0]).toLowerCase() ===
      user.toLowerCase() + "." + d.key.toLowerCase(),
  );
export const managerRole = (a?: Member) =>
  ["Company admin", "Owner"].includes(a?.v[2]);
export const platform = (db: any, a?: Member) =>
  db.key === "LR" &&
  !db.managed &&
  eligible(db, a) &&
  managerRole(a) &&
  ["admin.lr", "owner.lr"].includes(String(a?.v[0]).toLowerCase());
export function eligible(d: any, a?: Member) {
  return (
    !!d &&
    d.status === "Active" &&
    d.reg[1][0].v[4] >= day() &&
    !!a &&
    a.v[5] === "Active" &&
    a.v[4] >= day() &&
    (managerRole(a) || branches(d).includes(a.v[1]))
  );
}
export function parseLogin(name: string) {
  const [user, code, ...extra] = name.trim().split(".");
  if (
    !loginPattern.test(user) ||
    !code ||
    extra.length ||
    !/^[a-z][a-z0-9]{1,14}$/i.test(code)
  )
    throw Error("Use Username.CompanyCode");
  return { user: user.toLowerCase(), code: code.toUpperCase() };
}
async function digest(password: string, salt: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bytes = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      iterations: 210000,
      salt: enc.encode(salt),
    },
    key,
    256,
  );
  return Array.from(new Uint8Array(bytes), (v) =>
    v.toString(16).padStart(2, "0"),
  ).join("");
}
export async function credential(password: string, mustChange = true) {
  check(
    password.trim().length >= 8 &&
      password.length <= 128 &&
      /\d/.test(password) &&
      /[a-z]/i.test(password),
    "Use 8–128 characters including a letter and a number",
  );
  const salt = crypto.randomUUID();
  return { salt, hash: await digest(password, salt), mustChange };
}
export async function verify(root: any, name: string, pass: string) {
  const { user, code } = parseLogin(name),
    d = root.tenants.find((t: any) => t.key === code),
    a = d && actorFor(d, user);
  const ok =
    eligible(d, a) &&
    (a.credential
      ? (await digest(pass, a.credential.salt)) === a.credential.hash
      : !d.managed && pass === code);
  check(ok, "Check your credentials, membership and company access");
  return {
    user,
    code,
    first: !!a.credential?.mustChange,
    role: a.v[2],
    id: a.id,
    credentialVersion: a.credential?.salt,
  };
}
export function startSession(
  root: any,
  session: Awaited<ReturnType<typeof verify>>,
  password?: Credential,
) {
  const d = root.tenants.find((t: any) => t.key === session.code),
    a = d && actorFor(d, session.user);
  check(
    eligible(d, a) &&
      a.id === session.id &&
      session.role === a.v[2] &&
      session.credentialVersion === a.credential?.salt,
    "Account is no longer available",
  );
  if (a.credential?.mustChange) {
    check(password && !password.mustChange, "Change your temporary password");
    a.credential = password;
    for (const c of d.recoveryCases ?? [])
      if (c.member === a.id && c.state === "Issued") {
        c.state = "Closed";
        log(d, a.v[0], "Recovery completed", c.id);
      }
  }
  for (const t of root.tenants) t.owner = false;
  root.current = d.key;
  root.user = session.user;
  root.signedAt = Date.now();
  d.owner = a.v[2] === "Owner" && d.reg[1][0].v[2] === "Verified";
  a.v[3] = day();
  log(d, session.user, "Sign in", d.key);
}
export type Action = "View" | "Create" | "Review" | "Export" | "Configure";
export type Rule = {
  id: string;
  subject: string;
  module: number;
  branch: string;
  action: Action;
  effect: "Allow" | "Deny";
  until: string;
  channel: string;
  limit?: number;
};
export function permits(
  d: any,
  a: Member | undefined,
  m: number,
  action: Action,
  branch: string,
  base: boolean,
  amount = 0,
) {
  if (
    !a ||
    a.credential?.mustChange ||
    !eligible(d, a) ||
    d.hidden.includes(m) ||
    (!managerRole(a) && branch !== a.v[1]) ||
    ["Franchise", "Driver", "Supplier"].includes(a.v[2])
  )
    return false;
  if (
    m === 15 &&
    (a.v[2] !== "Owner" ||
      !d.owner ||
      d.reg[1][0].v[2] !== "Verified" ||
      (d.ownerExpiry && d.ownerExpiry < day()) ||
      !d.channels.some((c: string) => c.startsWith("B2B ")))
  )
    return false;
  if (m === 11 && !d.channels.includes("B2B Sell")) return false;
  if (m === 14 && !d.channels.some((c: string) => ["B2C", "D2C"].includes(c)))
    return false;
  if (!managerRole(a) && [1, 3, 4, 5, 15, 29, 30].includes(m)) return false;
  const rules: Rule[] = (d.accessRules || []).filter(
    (r: Rule) =>
      r.subject === a.v[0] &&
      r.module === m &&
      r.action === action &&
      r.until >= day() &&
      (r.channel === "*" || d.channels.includes(r.channel)) &&
      (r.branch === "*" ||
        r.branch === branch ||
        (branch === "All branches" && r.effect === "Deny")),
  );
  if (
    rules.some(
      (r) => r.effect === "Deny" || (r.limit != null && amount > r.limit),
    )
  )
    return false;
  return base || rules.some((r) => r.effect === "Allow");
}
