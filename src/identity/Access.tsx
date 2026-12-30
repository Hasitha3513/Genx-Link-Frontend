import { activeCases, canReset, requestRecovery, reviewCase } from "./recovery";
import { Brand } from "../experience/Brand";
import React, { useState } from "react";
import {
  actorFor,
  parseLogin,
  credential,
  verify,
  startSession,
  managerRole,
  loginPattern,
  Rule,
} from "./login";
import { branches, day, add, uid, log, check } from "../../engine.js";
import { Grid } from "../../ui.jsx";
export function Login({ root, run, go, change, requestedPage }: any) {
  const [name, set] = useState(root.loginHint || "owner.LR"),
    [password, pass] = useState(root.loginHint ? "" : "LR"),
    [first, ask] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  let greeting = "";
  try {
    const { code } = parseLogin(name);
    const company = root.tenants.find((t: any) => t.key === code);
    if (company) greeting = "Welcome to " + company.name;
  } catch {
    // Partial usernames are normal while typing.
  }
  return (
    <section>
      <Brand size="large" />
      <small>RETAIL &amp; WHOLESALE ERP · DEMO</small>
      <h1>{first ? "Change temporary password" : "Company sign in"}</h1>
      <p>
        {first
          ? "Use at least eight characters including a letter and a number."
          : "Your company code selects the workspace. Use demo credentials only. Sample accounts use the company code as password."}
      </p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          fail("");
          wait(true);
          try {
            const session = await verify(root, name, password);
            if (session.first && !first) {
              ask(true);
              return;
            }
            const next = String(f.get("replacement") || "");
            if (first)
              check(
                next === f.get("confirm") && next !== password,
                "Passwords must match and differ from the temporary password",
              );
            const hash = first ? await credential(next, false) : undefined;
            if (
              run((_: any, r: any) => {
                startSession(r, session, hash);
                delete r.loginHint;
              }, "Workspace opened")
            ) {
              change("All branches");
              const manager = ["Company admin", "Owner"].includes(session.role);
              const destination =
                session.role === "Owner" &&
                ["Owner portal", "Owner trade"].includes(requestedPage)
                  ? requestedPage
                  : session.code === "LR" &&
                      manager &&
                      requestedPage === "Companies"
                    ? "Companies"
                    : manager
                      ? "Overview"
                      : session.role === "Cashier"
                        ? "Point of sale"
                        : "Modules";
              go(destination);
            }
          } catch (e) {
            fail((e as Error).message);
          } finally {
            wait(false);
          }
        }}
      >
        <label>
          Username.CompanyCode
          <input
            required
            readOnly={first}
            value={name}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <strong role="status">{greeting}</strong>
        {first ? (
          <>
            <label>
              New demo password
              <input
                name="replacement"
                autoComplete="new-password"
                required
                type="password"
              />
            </label>
            <label>
              Confirm password
              <input
                name="confirm"
                autoComplete="new-password"
                required
                type="password"
              />
            </label>
          </>
        ) : (
          <label>
            Demo password
            <input
              type="password"
              required
              autoComplete="off"
              value={password}
              onChange={(e) => pass(e.target.value)}
            />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="gold">
          {first ? "Change password and enter" : "Open ERP"}
        </button>
      </form>
      {!first && (
        <button
          type="button"
          disabled={busy || !name.trim()}
          onClick={() => {
            fail("");
            run(
              (_: any, r: any) => requestRecovery(r, name),
              "If the account exists, its support team can review the request. This demo sends no email.",
            );
          }}
        >
          Forgot password?
        </button>
      )}
      {first ? (
        <button
          onClick={() => {
            ask(false);
            pass("");
          }}
        >
          Back to sign in
        </button>
      ) : (
        <div className="row">
          {[
            "admin.LR",
            "owner.LR",
            "owner.HILL",
            "owner.METRO",
            "cashier.LR",
            "supplier.LR",
            "franchise.LR",
            "driver.LR",
          ].map((x) => (
            <button
              key={x}
              onClick={() => {
                set(x);
                pass(x.split(".")[1]);
                fail("");
              }}
            >
              {x}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
export function Security({ db, run, actor }: any) {
  const [error, fail] = useState(""),
    [selected, select] = useState(""),
    [user, pick] = useState("");
  const cases = activeCases(db);
  const staff = db.reg[3].filter((x: any) => !managerRole(x)),
    rules: Rule[] = db.accessRules || [];
  const target = staff.find((a: any) => a.v[0] === user) || staff[0];
  return (
    <>
      <section>
        <h2>Account recovery · {cases.length}</h2>
        <p>
          Verify identity independently before assigning a temporary password.
          Share it privately. Owner recovery requires separate ownership
          verification.
        </p>
        {cases.length > 0 && (
          <Grid
            heads={["Case", "Member", "State", "Review"]}
            rows={cases.map((c) => {
              const m = db.reg[3].find((m: any) => m.id === c.member);
              return [
                c.id,
                m?.v[0] ?? "Unavailable",
                c.state,
                c.state === "Issued" ? (
                  "Awaiting password change"
                ) : canReset(db, actor, m) ? (
                  <div className="row">
                    <button
                      onClick={() => {
                        select(m.v[0]);
                        document
                          .getElementById("reset-form")
                          ?.scrollIntoView?.();
                      }}
                    >
                      Review reset
                    </button>
                    <button
                      onClick={() =>
                        run(
                          (d: any, r: any) => reviewCase(d, r.user, c.id),
                          "Request declined",
                        )
                      }
                    >
                      Decline
                    </button>
                  </div>
                ) : m?.v[2] === "Owner" ? (
                  "Ownership review"
                ) : (
                  "Owner only"
                ),
              ];
            })}
          />
        )}
        <h2>Member access</h2>
        <p>
          {db.reg[3].length} accounts · {db.limits?.seats || "Demo"} seats. Use
          the exact partner, supplier or assigned driver name for a restricted
          portal.
        </p>
        <Grid
          heads={["Username", "Role", "Branch", "State", "Access"]}
          rows={db.reg[3].map((a: any) => [
            a.v[0],
            a.v[2],
            a.v[1],
            a.credential?.mustChange ? "First login" : a.v[5],
            !managerRole(a) ? (
              <button onClick={() => select(a.v[0])}>Reset password</button>
            ) : a.v[2] === "Company admin" && actor.v[2] === "Owner" ? (
              <button onClick={() => select(a.v[0])}>Reset password</button>
            ) : (
              "Protected"
            ),
          ])}
        />
        <form
          id="reset-form"
          key={selected}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f: any = Object.fromEntries(new FormData(form));
            fail("");
            try {
              const hash = await credential(f.password);
              if (
                run((d: any, r: any) => {
                  if (selected) {
                    const a = d.reg[3].find((a: any) => a.v[0] === selected);
                    check(
                      canReset(d, actorFor(d, r.user), a),
                      "Protected account",
                    );
                    const c = activeCases(d).find((c) => c.member === a.id);
                    if (c && c.state !== "Issued")
                      return reviewCase(d, r.user, c.id, hash);
                    a.credential = hash;
                    log(d, actor.v[0], "Password reset", selected);
                    return;
                  }
                  check(
                    loginPattern.test(f.user) && !actorFor(d, f.user),
                    "Use a unique username without a company suffix",
                  );
                  check(
                    !d.limits || d.reg[3].length < d.limits.seats,
                    "Seat limit reached",
                  );
                  const link = f.link.trim();
                  if (["Driver", "Franchise", "Supplier"].includes(f.role))
                    check(
                      link &&
                        d.reg[
                          f.role === "Driver"
                            ? 22
                            : f.role === "Supplier"
                              ? 10
                              : 24
                        ].some(
                          (r: any) =>
                            r.branch === f.branch &&
                            r.v[f.role === "Driver" ? 1 : 0] === link,
                        ),
                      "Create a matching branch record first",
                    );
                  const name = f.user + "." + d.key;
                  add(
                    d,
                    3,
                    [name, f.branch, f.role, "New", f.until, "Active"],
                    f.branch,
                    { employee: link, credential: hash },
                  );
                  log(d, actor.v[0], "Member created", name, f.branch);
                }, "Temporary password assigned")
              ) {
                form.reset();
                select("");
              }
            } catch (e) {
              fail((e as Error).message);
            }
          }}
        >
          <h2>{selected ? "Reset " + selected : "Add a member"}</h2>
          <div className="fields">
            {!selected && (
              <>
                <label>
                  Username
                  <input name="user" required />
                </label>
                <label>
                  Role
                  <select name="role">
                    {[
                      "Cashier",
                      "Buyer",
                      "Storekeeper",
                      "Accountant",
                      "Analyst",
                      "Dispatcher",
                      "Driver",
                      "Supplier",
                      "Franchise",
                    ].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Branch
                  <select name="branch">
                    {branches(db).map((s: string) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Employee or linked name
                  <input name="link" />
                </label>
                <label>
                  Valid through
                  <input
                    name="until"
                    required
                    type="date"
                    min={day()}
                    defaultValue={day(90)}
                  />
                </label>
              </>
            )}
            <label>
              Temporary demo password
              <input
                type="password"
                autoComplete="new-password"
                name="password"
                required
                minLength={8}
              />
            </label>
          </div>
          {selected && (
            <label>
              <input type="checkbox" required /> I verified this member’s
              identity
            </label>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button className="gold">
              {selected ? "Reset password" : "Create member"}
            </button>
            {selected && (
              <button type="button" onClick={() => select("")}>
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>
      <section>
        <h2>Permission policies</h2>
        <p>
          Role access applies first. A denial overrides a grant. Member, branch,
          enabled channel and expiry must match. Owner access cannot be
          delegated.
        </p>
        {target ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f: any = Object.fromEntries(new FormData(e.currentTarget));
              run((d: any) => {
                const rule = {
                  ...f,
                  subject: target.v[0],
                  module: +f.module,
                  branch: target.v[1],
                  id: uid(),
                  limit: f.limit ? +f.limit : undefined,
                };
                check(
                  !rule.limit || rule.action === "Create",
                  "Amount limits apply to new requests only",
                );
                (d.accessRules ??= []).unshift(rule);
                log(
                  d,
                  actor.v[0],
                  rule.effect + " " + rule.action,
                  rule.subject,
                  rule.branch,
                );
              }, "Policy added");
            }}
          >
            <div className="fields">
              <label>
                Member
                <select
                  value={target.v[0]}
                  onChange={(e) => pick(e.target.value)}
                >
                  {staff.map((x: any) => (
                    <option key={x.id}>{x.v[0]}</option>
                  ))}
                </select>
              </label>
              <label>
                Module
                <select name="module">
                  {catalog.map(
                    (x, i) =>
                      ![1, 3, 4, 5, 15, 29, 30].includes(i + 1) &&
                      !db.hidden.includes(i + 1) && (
                        <option value={i + 1} key={i}>
                          {x[0]}
                        </option>
                      ),
                  )}
                </select>
              </label>
              <label>
                Action
                <select name="action">
                  <option>View</option>
                  <option>Create</option>
                  <option>Export</option>
                </select>
              </label>
              <label>
                Decision
                <select name="effect">
                  <option>Deny</option>
                  <option>Allow</option>
                </select>
              </label>
              <label>
                When channel is active
                <select name="channel">
                  <option value="*">Any</option>
                  {db.channels.map((x: string) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Until
                <input
                  name="until"
                  min={day()}
                  type="date"
                  required
                  defaultValue={day(30)}
                />
              </label>
              <label>
                Request limit · LKR
                <input name="limit" type="number" min={1} />
              </label>
            </div>
            <button className="gold">Add policy for {target.v[1]}</button>
          </form>
        ) : (
          <p>Add a staff member to configure a rule.</p>
        )}
        <Grid
          heads={[
            "Member",
            "Module",
            "Permission",
            "Conditions",
            "Until",
            "Action",
          ]}
          rows={rules.map((x) => [
            x.subject,
            catalog[x.module - 1][0],
            x.effect + " " + x.action,
            [x.branch, x.channel, x.limit].filter(Boolean).join(" · "),
            x.until,
            <button
              onClick={() =>
                run((d: any) => {
                  d.accessRules = d.accessRules.filter(
                    (r: Rule) => r.id !== x.id,
                  );
                  log(d, actor.v[0], "Removed policy", x.id);
                }, "Rule removed")
              }
            >
              Remove
            </button>,
          ])}
        />
      </section>
    </>
  );
}
