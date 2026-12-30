import { Workflows } from "./workflows/Workspace.jsx";
import { activeCases, routeCase, changeAccess } from "./src/identity/recovery";
import { renew, balance } from "./billing.js";
import { Brand } from "./src/experience/Brand";
import { BrowserRouter, useSearchParams } from "react-router-dom";
import { QueryClientProvider, QueryClient } from "@tanstack/react-query";

import { Login, Security } from "./src/identity/Access";
import {
  actorFor,
  eligible,
  managerRole,
  platform,
  permits,
} from "./src/identity/login";
import { Registration } from "./src/platform/Registration";
import { Owner, Partner, Connections } from "./src/platform/Portals";
import { Controls, Folders } from "./src/experience/Controls";
import { Language, useText, useUI } from "./src/experience/preferences";
const client = new QueryClient();
const pages = {
  supplier: "Supplier portal",
  delivery: "Delivery portal",
  franchise: "Franchise portal",
  companies: "Companies",
  retail: "Retail store",
  owner: "Owner portal",
  pos: "Point of sale",
  trade: "Owner trade",
  access: "Access preview",
  ecosystem: "Connections",
  erp: "Overview",
  modules: "Modules",
  workflows: "ERP workflows",
};
import { Billing } from "./billing.jsx";
import React, { useState as state, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  LayoutDashboard,
  Layers,
  ShoppingBag,
  Store,
  Handshake,
  Menu,
  X,
  Search,
  Boxes,
  Wallet,
  Users,
  Building2,
  ChartNoAxesCombined,
  ShieldCheck,
  Plus,
  Minus,
  Check,
  ShoppingCart,
  Package,
  ReceiptText,
  FileCheck2,
  ClipboardList,
  SlidersHorizontal,
  BookOpen,
  PanelLeft,
  ArrowUpRight,
  Truck,
  ScanBarcode,
} from "lucide-react";
import { read, resolve, visible, commit } from "./store.js";
import {
  privateAccess,
  partnerRows,
  active,
  branches,
  number,
  make,
  day,
  log,
  check,
  product,
  move,
  add,
  sum,
  money,
  code,
  release,
  local,
  uid,
} from "./engine.js";
import { Commerce } from "./commerce.jsx";
import { Workspace } from "./workspace.jsx";
import { Grid } from "./ui.jsx";
import {
  Building,
  LogOut,
  Settings,
  ChevronRight,
  SearchIcon,
  UserRound,
} from "lucide-react";
const groups = [
    "Foundation",
    "Stock & supply",
    "Sales & trade",
    "Customer & finance",
    "Operations",
    "Governance",
  ],
  icons = [Building2, Boxes, Store, Users, Truck, ShieldCheck];
function App({ settings, apply }) {
  const t = useText(),
    { show, folded } = useUI();
  const [params, navigate] = useSearchParams();
  const route = params.get("portal");
  const page = params.has("module")
    ? Number(params.get("module")) - 1
    : Object.hasOwn(pages, route)
      ? pages[route]
      : "Overview";
  const set = (p) => {
    show("");
    navigate(
      typeof p === "number"
        ? { module: String(p + 1) }
        : p === "Retail store"
          ? { portal: "retail" }
          : p === "Overview"
            ? {}
            : {
                portal: Object.keys(pages).find((k) => pages[k] === p) || "erp",
              },
    );
  };
  const [root, update] = state(read),
    [menu, open] = state(false),
    [branch, change] = state("All branches"),
    [error, msg] = state(""),
    [notice, say] = state("");
  const storefront = new URLSearchParams(window.location.search)
    .get("store")
    ?.toUpperCase();
  const requested = root.tenants.find((x) => x.key === storefront);
  const db = requested || root.tenants.find((x) => x.key === root.current),
    actor = actorFor(db, root.user),
    manager = managerRole(actor);
  const scope = manager
    ? branch === "All branches" || branches(db).includes(branch)
      ? branch
      : "All branches"
    : actor?.v[1];
  const can = (m) =>
    Number.isInteger(m) &&
    m >= 1 &&
    m <= 30 &&
    visible(db, root.user, m, scope);
  const permission = (m, act, amount = 0, b = scope) =>
    can(m) &&
    permits(
      db,
      actor,
      m,
      act,
      b,
      manager || (act === "Create" && actor?.v[2] !== "Analyst"),
      amount,
    );
  const go = (p) => {
    open(false);
    msg("");
    say("");
    set(p);
    window.scrollTo(0, 0);
  };
  const run = (fn, success = "Saved", action = "") => {
    try {
      const { root: next, result } = commit(root, fn, action, db.key);
      update(next);
      msg("");
      say(typeof success === "function" ? success(result) : success);
      return true;
    } catch (e) {
      msg(e.message);
      say("");
      return false;
    }
  };
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "genex.commerce.v2") {
        const latest = read();
        if (
          !storefront &&
          (latest.current !== root.current || latest.user !== root.user)
        ) {
          window.location.reload();
          return;
        }
        update(latest);
      }
    };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [root.current, root.user, storefront]);
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => say(""), 4000);
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (db.holds.some((h) => h.web && h.until <= Date.now()))
        run((d) => {
          d.holds
            .filter((h) => h.web && h.until <= Date.now())
            .forEach((h) => release(d, h));
        }, "Expired holds released");
    }, 3000);
    return () => clearInterval(timer);
  }, [root]);
  const ctx = {
    requestedPage: page,
    permission,
    settings,
    apply,
    scope,
    db,
    run,
    go,
    branch: scope,
    can,
    manager,
    actor,
    root,
    change,
  };
  const links = [
    ["Overview", LayoutDashboard],
    ["Modules", Layers],
    ["ERP workflows", Layers],
    ["Point of sale", ScanBarcode, 13],
    ["Retail store", ShoppingBag, 14],
    ["Owner trade", Handshake, 15],
    ...(platform(db, actor) ? [["Companies", Building2]] : []),
    ...(db.owner ? [["Owner portal", Building]] : []),
    ["Connections", Store],
    ["Access preview", ShieldCheck],
  ];
  const visibleLinks = links.filter(([k, , m]) =>
    m
      ? can(m) &&
        (m !== 14 || active(db, "B2C") || active(db, "D2C")) &&
        (m !== 15 || active(db, "B2B Buy"))
      : manager || k === "Modules",
  );
  const store = page === "Retail store" && can(14),
    denied =
      !eligible(db, actor) ||
      db.reg[1][0].v[4] < day() ||
      !root.user ||
      !actor ||
      actor.v[5] !== "Active" ||
      actor.v[4] < day();
  const available = manager ? branches(db) : [scope];
  const alert = (
    <>
      {error && (
        <div className="alert" role="alert">
          {error}
          <button onClick={() => msg("")} aria-label="Dismiss">
            <X />
          </button>
        </div>
      )}
      {notice && (
        <div className="success" role="status">
          {notice}
        </div>
      )}
    </>
  );
  if (storefront) {
    if (
      !requested ||
      db.hidden.includes(14) ||
      db.status !== "Active" ||
      db.reg[1][0].v[4] < day() ||
      !(active(db, "B2C") || active(db, "D2C"))
    )
      return (
        <main>
          <section>
            <h1>Store unavailable</h1>
          </section>
        </main>
      );
    return (
      <div className="layout shop">
        <main>
          <header>
            <strong>
              <ShoppingBag />
              {db.profile.brand || db.name} Market
            </strong>
            <small>Demo store</small>
          </header>
          <div className="body">
            {alert}
            <Commerce
              {...ctx}
              manager={false}
              branch="All branches"
              channel="Retail store"
              shopper="Store guest"
            />
          </div>
        </main>
      </div>
    );
  }
  if (denied)
    return (
      <div className="signin">
        {alert}
        <Login {...ctx} />
      </div>
    );
  if (["Franchise", "Driver", "Supplier"].includes(actor.v[2]))
    return <Partner {...ctx} alert={alert} />;
  return (
    <div
      style={{
        "--accent": /^#[a-f0-9]{6}$/i.test(db.profile.accent)
          ? db.profile.accent
          : "#118578",
      }}
      className={"layout " + (store ? "shop " : folded ? "folded " : "")}
    >
      {!store && (
        <>
          <aside className={menu ? "open" : ""}>
            <div className="brand">
              <Brand />
              <button
                className="mobile"
                aria-label="Close navigation"
                onClick={() => open(false)}
              >
                <X />
              </button>
            </div>
            <small>RETAIL &amp; WHOLESALE</small>
            {visibleLinks.map(([k, I]) => (
              <button
                key={k}
                className={page === k ? "on" : ""}
                onClick={() => go(k)}
              >
                <I />
                {t(k)}
              </button>
            ))}
            <small>WORKSPACES</small>
            <Folders go={go} can={can} />
            {manager && !platform(db, actor) && (
              <button
                onClick={() => {
                  if (
                    run((d, r) => {
                      r.user = "";
                      d.owner = false;
                      r.loginHint = "admin.LR";
                    }, "")
                  )
                    go("Overview");
                }}
              >
                Platform sign in
              </button>
            )}
            <div className="foot">
              Local demo · {db.key}
              <br />
              Sample data on this device
            </div>
            <button
              onClick={() =>
                run(
                  (d, r) => {
                    d.owner = false;
                    r.user = "";
                    delete r.loginHint;
                    show("");
                  },
                  "",
                  "Sign out",
                )
              }
            >
              <LogOut /> {t("Sign out")}
            </button>
          </aside>
          {menu && (
            <button
              className="shade"
              aria-label="Dismiss navigation"
              onClick={() => open(false)}
            />
          )}
        </>
      )}
      <main>
        <header>
          {store ? (
            <>
              <strong>
                <ShoppingBag />
                {db.profile.brand || db.name} Market
              </strong>
              <a href={"?store=" + db.key} target="_blank" rel="noopener">
                Customer view ↗
              </a>
              <button onClick={() => go(manager ? "Overview" : "Modules")}>
                Exit preview
              </button>
            </>
          ) : (
            <>
              <button
                className="mobile"
                aria-label="Open navigation"
                onClick={() => open(true)}
              >
                <Menu />
              </button>
              <strong>
                {db.profile.mark ? (
                  <span className="tenant-mark">{db.profile.mark}</span>
                ) : (
                  <Building2 />
                )}
                {db.profile.brand || db.name}
              </strong>
              <Controls
                key={db.key + root.user}
                {...ctx}
                links={visibleLinks}
              />
              <select
                aria-label="Select branch"
                value={scope}
                onChange={(e) => {
                  change(e.target.value);
                  msg("");
                }}
              >
                {[...(manager ? ["All branches"] : []), ...available].map(
                  (x) => (
                    <option key={x}>{x}</option>
                  ),
                )}
              </select>
              <button
                className="identity"
                onClick={() => go(manager ? "Access preview" : "Modules")}
              >
                <span>{actor.v[2].slice(0, 2).toUpperCase()}</span>
                {db.owner ? "Verified owner" : actor.v[2]}
              </button>
            </>
          )}
        </header>
        <div className="body" key={[db.key, root.user, page, scope].join("|")}>
          {alert}
          {typeof page === "number" ? (
            can(page + 1) ? (
              <Workspace {...ctx} i={page} />
            ) : (
              <section>
                <h2>Access restricted</h2>
                <p>
                  This workspace requires an enabled module and appropriate
                  membership.
                </p>
                {manager && (
                  <button onClick={() => go("Access preview")}>
                    Access preview
                  </button>
                )}
              </section>
            )
          ) : !visibleLinks.some(([k]) => k === page) ? (
            <section>
              <h2>Access restricted</h2>
              <p>
                {[
                  "Supplier portal",
                  "Franchise portal",
                  "Delivery portal",
                ].includes(page)
                  ? "Sign in with the matching partner or driver account."
                  : page === "Owner portal" || page === "Owner trade"
                    ? "Sign in as a verified owner with the appropriate business channels."
                    : page === "Companies"
                      ? "Use the platform administrator demo account."
                      : "Your role or company settings do not include this workspace."}
              </p>
              <div className="row">
                <button onClick={() => go("Modules")}>Return to modules</button>
                <button
                  onClick={() =>
                    run((d, r) => {
                      r.user = "";
                      d.owner = false;
                      r.loginHint =
                        {
                          Companies: "admin.LR",
                          "Supplier portal": "supplier.LR",
                          "Franchise portal": "franchise.LR",
                          "Delivery portal": "driver.LR",
                        }[page] ||
                        db.reg[3].find((x) => x.v[2] === "Owner")?.v[0];
                    }, "")
                  }
                >
                  Switch account
                </button>
              </div>
            </section>
          ) : page === "Overview" ? (
            <Home {...ctx} />
          ) : page === "Modules" ? (
            <Catalog {...ctx} />
          ) : page === "ERP workflows" ? (
            <Workflows {...ctx} />
          ) : page === "Owner portal" ? (
            <Owner {...ctx} />
          ) : page === "Connections" ? (
            <Connections {...ctx} />
          ) : page === "Companies" ? (
            <Companies {...ctx} />
          ) : page === "Access preview" ? (
            <Access {...ctx} />
          ) : (
            <Commerce {...ctx} channel={page} />
          )}
        </div>
      </main>
    </div>
  );
}
function Companies({ db, run: commitAction, go, root, change }) {
  const run = (fn, message) =>
    commitAction((d, r) => {
      check(
        r.current === d.key && platform(d, actorFor(d, r.user)),
        "Platform access expired",
      );
      return fn(d, r);
    }, message);
  const [selected, pick] = state(db.key);
  const target = root.tenants.find((t) => t.key === selected) || db;
  const [decision, review] = state(null);
  const pending = root.tenants.flatMap((t) =>
    activeCases(t).map((c) => ({
      ...c,
      company: t.name,
      key: t.key,
      owner: t.reg[3].some((m) => m.id === c.member && m.v[2] === "Owner"),
    })),
  );
  const [filter, setFilter] = state("Companies");
  const [query, search] = state("");
  const [sector, choose] = state("");
  const groups = {
    Companies: () => true,
    Active: (t) => t.status === "Active" && t.reg[1][0].v[4] >= day(),
    "Renew within 30 days": (t) =>
      t.reg[1][0].v[4] >= day() && t.reg[1][0].v[4] <= day(30),
    Suspended: (t) => t.status === "Suspended",
    Expired: (t) => t.reg[1][0].v[4] < day(),
    Overdue: (t) => t.billing?.some((i) => balance(i).overdue > 0),
    Reconciliation: (t) =>
      t.billing?.some((i) => i.pending || balance(i).credit > 0),
  };
  const pool = root.tenants.filter(
    (t) =>
      (!sector || t.sector === sector) &&
      [t.name, t.key, t.reg[1][0].v[3]]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const listed = pool.filter(groups[filter]);
  const scoped = (fn, message) =>
    run(
      (d, r) =>
        fn(
          r.tenants.find((t) => t.key === target.key),
          r,
        ),
      message,
    );
  return (
    <>
      <small>GenX Link · SaaS administration · Demo</small>
      <div className="row spread">
        <h1>Companies</h1>
        <button
          className="gold"
          onClick={() =>
            document
              .getElementById("register-company")
              ?.scrollIntoView({ behavior: "smooth" })
          }
        >
          New company
        </button>
      </div>
      <div className="kpis">
        {Object.entries(groups).map(([label, predicate]) => (
          <button
            aria-pressed={filter === label}
            className={filter === label ? "gold" : ""}
            key={label}
            onClick={() => {
              setFilter(label);
              document.getElementById("directory")?.scrollIntoView();
            }}
          >
            <span>{label}</span>
            <strong>{pool.filter(predicate).length}</strong>
          </button>
        ))}
        <button onClick={() => setFilter("Companies")}>
          <span>Members</span>
          <strong>{sum(pool.map((t) => t.reg[3].length))}</strong>
        </button>
      </div>
      <section>
        <h2>Recovery inbox · {pending.length}</h2>
        {pending.length === 0 ? (
          <p>No open password requests.</p>
        ) : (
          <Grid
            heads={["Company", "Case", "Requested", "State", "Action"]}
            rows={pending.map((c) => [
              c.company,
              c.id,
              c.opened.slice(0, 10),
              c.state,
              c.state === "Requested" ? (
                <button
                  onClick={() =>
                    run(
                      (_, r) => routeCase(r, c.key, c.id),
                      "Review notified in this demo",
                    )
                  }
                >
                  {c.owner ? "Flag ownership review" : "Route to company"}
                </button>
              ) : c.owner ? (
                "Ownership verification required"
              ) : (
                "Company review"
              ),
            ])}
          />
        )}
      </section>
      <section>
        <h2 id="directory">Local workspaces</h2>
        <div className="fields">
          <label>
            Company, code or plan
            <input
              type="search"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <label>
            Business ecosystem
            <select value={sector} onChange={(e) => choose(e.target.value)}>
              <option value="">All sectors</option>
              {[
                ...new Set(root.tenants.map((t) => t.sector).filter(Boolean)),
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="row spread">
          <strong>
            {filter} · {listed.length} results
          </strong>
          <button
            onClick={() => {
              setFilter("Companies");
              search("");
              choose("");
            }}
          >
            Clear filters
          </button>
        </div>
        <Grid
          key={filter + sector + query}
          heads={[
            "Business",
            "Code",
            "Plan",
            "Access",
            "Expiry",
            "Session",
            "Subscription",
          ]}
          rows={listed.map((t) => [
            <button
              onClick={() => {
                pick(t.key);
                document.getElementById("subscription")?.scrollIntoView();
              }}
            >
              {t.name}
            </button>,
            t.key,
            t.reg[1][0].v[3],
            t.status === "Active" && t.reg[1][0].v[4] < day()
              ? "Expired"
              : t.status,
            t.reg[1][0].v[4],
            <button
              disabled={
                t.status !== "Active" || t.reg[1][0].v[4] < day() || t.managed
              }
              onClick={() => {
                if (run((d, r) => resolve(r, "owner." + t.key, t.key))) {
                  change("All branches");
                  go("Overview");
                }
              }}
            >
              {t.managed ? "Private account" : "Open as owner"}
            </button>,
            <button
              disabled={t.key === db.key}
              onClick={() =>
                review({ key: t.key, name: t.name, status: t.status })
              }
            >
              {t.status === "Active" ? "Suspend" : "Resume"}
            </button>,
          ])}
        />
      </section>
      <section>
        {decision && (
          <form
            key={decision.key}
            onSubmit={(e) => {
              e.preventDefault();
              const reason = new FormData(e.currentTarget).get("reason");
              if (
                run(
                  (_, r) =>
                    changeAccess(r, decision.key, decision.status, reason),
                  "Company access updated",
                )
              ) {
                pick(decision.key);
                review(null);
              }
            }}
          >
            <h3>
              {decision.status === "Active" ? "Suspend" : "Resume"}{" "}
              {decision.name}?
            </h3>
            <p>Subscription dates and membership limits stay unchanged.</p>
            <label>
              Reason
              <input
                autoFocus
                name="reason"
                required
                minLength={5}
                maxLength={160}
              />
            </label>
            <button>Confirm access change</button>
            <button type="button" onClick={() => review(null)}>
              Cancel
            </button>
          </form>
        )}
        <h2 id="subscription">Manage subscription · {target.name}</h2>
        <label>
          Company
          <select value={target.key} onChange={(e) => pick(e.target.value)}>
            {root.tenants.map((t) => (
              <option key={t.key} value={t.key}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <p>
          {target.sector} · {target.reg[1][0].v[3]} · Renewal{" "}
          {target.reg[1][0].v[4]} · {target.channels.join(" / ")}
        </p>
        <form
          className="row"
          key={target.key + target.reg[1][0].v[4]}
          onSubmit={(e) => {
            e.preventDefault();
            const f = Object.fromEntries(new FormData(e.currentTarget));
            scoped((d) => {
              renew(d, f.expiry);
            }, "Renewal recorded");
          }}
        >
          <label>
            Renew through
            <input
              name="expiry"
              type="date"
              min={
                target.reg[1][0].v[4] > day() ? target.reg[1][0].v[4] : day()
              }
              required
              defaultValue={target.reg[1][0].v[4]}
            />
          </label>
          <button>Renew</button>
        </form>
        {target.accessHistory?.length > 0 && (
          <details>
            <summary>Access history · {target.accessHistory.length}</summary>
            <Grid
              heads={["Time (UTC)", "Operator", "State", "Reason"]}
              rows={target.accessHistory.map((x) => [
                x.at,
                x.by,
                x.status,
                x.reason,
              ])}
            />
          </details>
        )}
        {target.managed && (
          <button
            onClick={() => {
              if (
                run((d, r) => {
                  d.owner = false;
                  r.user = "";
                  r.loginHint = target.reg[3].find(
                    (x) => x.v[2] === "Owner",
                  ).v[0];
                }, "")
              )
                go("Overview");
            }}
          >
            Company sign in
          </button>
        )}
      </section>
      <Billing key={target.key} db={target} run={scoped} />
      <Registration run={run} go={go} />
    </>
  );
}
function Access(ctx) {
  const { db, run, go } = ctx;
  return (
    <>
      <h1>Access preview</h1>
      <section>
        <h2>Business session</h2>
        {!db.managed && (
          <div className="row">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                className={v === db.owner ? "gold" : ""}
                onClick={() =>
                  run(
                    (d, r) =>
                      resolve(r, (v ? "owner." : "admin.") + d.key, d.key),
                    "Identity switched",
                  )
                }
              >
                {v ? "Verified business owner" : "Company admin"}
              </button>
            ))}
          </div>
        )}
        <p>
          {db.sector} · {db.channels.join(" / ")}
        </p>
        <div className="row">
          <button onClick={() => go(3)}>Inspect permission rules</button>
          <button onClick={() => go("Connections")}>
            Business configuration
          </button>
          {privateAccess(db) && active(db, "B2B Buy") && (
            <button onClick={() => go("Owner trade")}>Open owner store</button>
          )}
        </div>
      </section>
      <Security {...ctx} />
    </>
  );
}
function Home({ db, branch, go, can, settings }) {
  const t = useText();
  const products = db.reg[6].map((x) => [
    x.v[1],
    x.v[3],
    x.v[4],
    x.trade,
    0,
    x.branch,
    x.v[0],
  ]);
  const stock = (d, i) =>
    d.reg[7].find(
      (r) => r.v[0] === products[i][6] && r.branch === products[i][5],
    )?.v[5] || 0;
  const [period, pick] = state(7),
    [sample, showSample] = state(db.key === "LR" && !db.sales.length);
  const step = period === 7 ? 1 : 5;
  const since = day(1 - period),
    dates = Array.from({ length: period / step }, (_, i) =>
      day(1 - period + i * step),
    );
  const days = dates.map((t) =>
    new Date(t + "T00:00:00Z").toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    }),
  );
  const sales = db.sales.filter(
    (x) =>
      (branch === "All branches" || x.branch === branch) &&
      x.date >= since &&
      x.date <= day() &&
      x.stage !== "Cancelled",
  );
  const receipts = sample ? [] : sales;
  const example =
    period === 7
      ? [42, 57, 48, 73, 62, 88, 79]
      : [196, 243, 186, 295, 254, 356];
  const buckets = dates.map((t, i) =>
    sample
      ? example[i] *
        1000 *
        (branch === "Kandy" ? 0.4 : branch === "Colombo" ? 0.6 : 1)
      : sum(
          receipts
            .filter((x) => x.date >= t && x.date < (dates[i + 1] || day(1)))
            .map((x) => x.total - (x.refunds || 0)),
        ),
  );
  const max = Math.max(1, ...buckets) * 1.15,
    points = buckets.map((v, i) => [
      24 + (552 * i) / (days.length - 1),
      180 - (v / max) * 164,
    ]),
    line = points.map(([x, y]) => x + "," + y).join(" ");
  const channels = ["Point of sale", "Retail store", "Wholesale"],
    values = channels.map((v, i) =>
      sample
        ? sum(buckets) * [0.52, 0.3, 0.18][i]
        : sum(
            receipts
              .filter((x) => x.channel === v)
              .map((x) => x.total - (x.refunds || 0)),
          ),
    ),
    pct = values.map((x) => (100 * x) / (sum(values) || 1));
  const items = products
    .map((x, i) => [x, i])
    .filter(([x]) => branch === "All branches" || x[5] === branch);
  return (
    <>
      <div className="row spread">
        <div>
          <small>BUSINESS OVERVIEW</small>
          <h1>{t("Sales & inventory")}</h1>
        </div>
        <button
          disabled={!can(13)}
          className="gold"
          onClick={() => go("Point of sale")}
        >
          <Plus />
          {t("New sale")}
        </button>
      </div>
      <div
        className="kpis"
        style={settings.Summary === false ? { display: "none" } : {}}
      >
        {[
          [Wallet, sample ? "Example sales" : "Net sales", money(sum(buckets))],
          [Package, "Available units", sum(items.map(([, i]) => stock(db, i)))],
          [ReceiptText, "Demo receipts", sales.length],
          [
            FileCheck2,
            "Pending reviews",
            db.items.filter(
              (x) =>
                x.status === "Submitted" &&
                (branch === "All branches" || x.branch === branch),
            ).length,
          ],
        ].map(([I, k, v], j) => (
          <button
            key={k}
            onClick={() => go([26, 6, "Point of sale", "Modules"][j])}
          >
            <I />
            <span>{t(k)}</span>
            <strong>{v}</strong>
          </button>
        ))}
      </div>
      <div
        className="charts"
        style={settings.Charts === false ? { display: "none" } : {}}
      >
        <section>
          <div className="row spread">
            <h2>{t("Sales trend")}</h2>
            {db.key === "LR" && (
              <select
                aria-label="Chart data"
                value={sample ? "examples" : "actual"}
                onChange={(e) => showSample(e.target.value === "examples")}
              >
                <option value="actual">Recorded sales</option>
                <option value="examples">Example data</option>
              </select>
            )}
            <select
              aria-label="Period"
              value={period}
              onChange={(e) => pick(+e.target.value)}
            >
              <option value="7">7 days</option>
              <option value="30">30 days</option>
            </select>
          </div>
          <svg
            className="plot"
            viewBox="0 0 600 218"
            role="img"
            aria-label={days
              .map((x, i) => x + " " + money(buckets[i]))
              .join(", ")}
          >
            <defs>
              <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <stop stopColor="#13a49b" stopOpacity=".26" />
                <stop offset="1" stopColor="#13a49b" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[30, 80, 130, 180].map((y) => (
              <path
                key={y}
                d={"M20 " + y + "H580"}
                stroke="#dce5ec"
                strokeDasharray="4 4"
              />
            ))}
            <polygon points={"24,180 " + line + " 576,180"} fill="url(#fade)" />
            <polyline
              points={line}
              fill="none"
              stroke="#008579"
              strokeWidth="4"
              strokeLinejoin="round"
            />
            {points.map(([x, y], i) => (
              <g key={x}>
                <circle
                  cx={x}
                  cy={y}
                  r="5"
                  fill="white"
                  stroke="#008579"
                  strokeWidth="3"
                />
                <text x={x} y={y - 14}>
                  {buckets[i] < 1000
                    ? buckets[i]
                    : +(buckets[i] / 1000).toFixed(1) + "k"}
                </text>
                <text x={x} y={207}>
                  {days[i]}
                </text>
              </g>
            ))}
          </svg>
          <p>
            {sample
              ? "Illustrative series · excludes transactions"
              : "Posted sales after refunds"}{" "}
            · LKR
          </p>
        </section>
        <section>
          <h2>{t("Sales by channel")}</h2>
          <div
            className="ring"
            style={{
              background: !sum(values)
                ? "#e1e8ed"
                : "conic-gradient(#0b887f " +
                  pct[0] +
                  "%, #ffbf42 0 " +
                  (100 - pct[2]) +
                  "%, #4763aa 0)",
            }}
          >
            <b>{period} days</b>
          </div>
          {channels.map((x, i) => (
            <div className="legend" key={x}>
              <i style={{ background: ["#0b887f", "#ffbf42", "#4763aa"][i] }} />
              {i === 2 ? "Wholesale" : x}
              <b>{pct[i].toFixed(1)}%</b>
            </div>
          ))}
        </section>
      </div>
      <section style={settings.Inventory === false ? { display: "none" } : {}}>
        <div className="row spread">
          <h2>{t("Stock by location")}</h2>
          <button onClick={() => go(6)}>Inventory</button>
        </div>
        <Grid
          heads={[
            "Product",
            "Pack",
            "Branch",
            "Retail",
            "Available",
            "Stock status",
          ]}
          rows={items.map(([x, i]) => [
            x[0],
            x[1],
            x[5],
            money(x[2]),
            stock(db, i),
            stock(db, i) < 10 ? "Low" : "In stock",
          ])}
        />
      </section>
    </>
  );
}
function Catalog({ go, db, can, manager }) {
  const t = useText();
  const [q, set] = state(""),
    [group, pick] = state("All groups");
  return (
    <>
      <small>ERP / MODULE DIRECTORY</small>
      <h1>{t("All workspaces")}</h1>
      <div className="row">
        <input
          type="search"
          placeholder="Search names, features or roles"
          aria-label="Search modules"
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <select
          aria-label="Group"
          value={group}
          onChange={(e) => pick(e.target.value)}
        >
          {["All groups", ...groups].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {groups.map((g, k) => {
        const ids = catalog
          .map((_, i) => i)
          .filter(
            (i) =>
              Math.floor(i / 5) === k &&
              (can(i + 1) ||
                (manager && i === 14 && !db.hidden.includes(15))) &&
              (group === "All groups" || group === g) &&
              (code(i) + catalog[i].join(" "))
                .toLowerCase()
                .includes(q.toLowerCase().trim()),
          );
        const I = icons[k];
        return ids.length ? (
          <section key={g}>
            <h2>
              <I />
              {g}
            </h2>
            {ids.map((i) => (
              <button className="module" key={i} onClick={() => go(i)}>
                <small>{code(i)}</small>
                {catalog[i][0]}
                <span>
                  {db.items.filter((x) => x.i === i && x.status === "Submitted")
                    .length || "0"}{" "}
                  pending
                </span>
              </button>
            ))}
          </section>
        ) : null;
      })}
      <p>Module directory · Search by code, feature or role</p>
    </>
  );
}

function Shell() {
  const [settings, apply] = state({});
  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme || "light";
    document.documentElement.lang = settings.lang || "en";
  }, [settings]);
  return (
    <Language.Provider value={settings.lang || "en"}>
      <App settings={settings} apply={apply} />
    </Language.Provider>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <QueryClientProvider client={client}>
      <Shell />
    </QueryClientProvider>
  </BrowserRouter>,
);
