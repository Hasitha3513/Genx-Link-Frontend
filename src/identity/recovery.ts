import { check, log, uid } from "../../engine.js";
import {
  actorFor,
  eligible,
  managerRole,
  parseLogin,
  platform,
  type Credential,
} from "./login";

export type Case = {
  id: string;
  member: string;
  opened: string;
  state: "Requested" | "Routed" | "Issued" | "Closed" | "Declined";
};
export function activeCases(d: any): Case[] {
  return (d.recoveryCases ?? []).filter(
    (c: Case) => !["Closed", "Declined"].includes(c.state),
  );
}
export function requestRecovery(root: any, name: string) {
  let parsed;
  try {
    parsed = parseLogin(name);
  } catch {
    return;
  }
  const d = root.tenants.find((t: any) => t.key === parsed.code);
  const a = d && actorFor(d, parsed.user);
  if (!a || activeCases(d).some((c) => c.member === a.id)) return;
  const id = "REC-" + uid();
  (d.recoveryCases ??= []).unshift({
    id,
    member: a.id,
    opened: new Date().toISOString(),
    state: "Requested",
  });
  log(d, "Self-service", "Recovery requested", id);
}
export function routeCase(root: any, key: string, id: string) {
  const source = root.tenants.find((t: any) => t.key === root.current);
  const actor = source && actorFor(source, root.user);
  check(source && platform(source, actor), "Platform access required");
  const d = root.tenants.find((t: any) => t.key === key);
  const c = d && activeCases(d).find((c) => c.id === id);
  check(c?.state === "Requested", "Request already handled");
  c.state = "Routed";
  log(d, actor!.v[0], "Recovery routed", id);
}
export function canReset(d: any, actor: any, target: any) {
  return (
    !!target &&
    eligible(d, actor) &&
    managerRole(actor) &&
    d.reg[3].includes(actor) &&
    d.reg[3].includes(target) &&
    actor.id !== target.id &&
    target.v[2] !== "Owner" &&
    (target.v[2] !== "Company admin" || actor.v[2] === "Owner")
  );
}
export function reviewCase(
  d: any,
  user: string,
  id: string,
  password?: Credential,
) {
  const actor = actorFor(d, user);
  const c = activeCases(d).find((c) => c.id === id);
  const target = d.reg[3].find((m: any) => m.id === c?.member);
  if (!c || !canReset(d, actor, target) || c.state === "Issued")
    throw Error("Review unavailable");
  if (password) {
    check(password.mustChange, "A temporary password is required");
    target.credential = password;
    c.state = "Issued";
  } else c.state = "Declined";
  log(d, actor!.v[0], "Recovery " + c.state, id);
}
export function changeAccess(
  root: any,
  key: string,
  expected: string,
  reason: string,
) {
  const source = root.tenants.find((t: any) => t.key === root.current);
  const actor = source && actorFor(source, root.user);
  const d = root.tenants.find((t: any) => t.key === key);
  check(
    source && platform(source, actor) && d && d !== source,
    "Select another company",
  );
  check(
    d.status === expected && ["Active", "Suspended"].includes(expected),
    "Company status changed",
  );
  const note = reason.trim();
  check(
    note.length >= 5 && note.length <= 160,
    "Enter a reason of 5–160 characters",
  );
  d.status = expected === "Active" ? "Suspended" : "Active";
  d.reg[1][0].v[5] = d.status;
  (d.accessHistory ??= []).unshift({
    at: new Date().toISOString(),
    by: actor!.v[0],
    status: d.status,
    reason: note,
  });
  log(d, actor!.v[0], "Subscription " + d.status, note);
}
