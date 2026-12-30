import React, { useState } from "react";
import { useForm } from "react-hook-form";
import Steps from "antd/es/steps";
import { day, check, log, branches } from "../../engine.js";
import {
  templates,
  sectors,
  allowedChannels,
  blocks,
  provision,
  register,
  plans,
  applyModel,
  core,
} from "../ecosystem/model";
import { managerRole } from "../identity/login";
export function Options({
  sector,
  channels,
  hidden,
  setHidden,
  setChannels,
}: any) {
  const off = blocks(channels);
  const toggle = (channel: string, enabled: boolean) => {
    const next = enabled
      ? [...channels, channel]
      : channels.filter((x: string) => x !== channel);
    setChannels(next);
    setHidden(
      hidden.filter(
        (n: number) => !(off.includes(n) && !blocks(next).includes(n)),
      ),
    );
  };
  return (
    <>
      <h2>Business ecosystem</h2>
      <div className="row">
        {allowedChannels(sector).map((c) => (
          <label className="chip" key={c}>
            <input
              type="checkbox"
              checked={channels.includes(c)}
              onChange={(e) => toggle(c, e.target.checked)}
            />
            {c}
          </label>
        ))}
      </div>
      <p>
        {channels.includes("B2B Buy") ? "Owner purchasing enabled. " : ""}
        {channels.includes("B2B Sell") ? "Wholesale selling enabled. " : ""}
        {off.includes(14)
          ? "Retail store unavailable."
          : "Retail store supports published B2C and D2C products."}
      </p>
      <details>
        <summary>
          Configure modules ·{" "}
          {
            catalog.filter(
              (_, i) => !off.includes(i + 1) && !hidden.includes(i + 1),
            ).length
          }{" "}
          of 30
        </summary>
        <div className="fields">
          {catalog.map((x, i) => (
            <label key={i}>
              <input
                type="checkbox"
                checked={!hidden.includes(i + 1) && !off.includes(i + 1)}
                disabled={core.includes(i + 1) || off.includes(i + 1)}
                onChange={(e) =>
                  setHidden(
                    e.target.checked
                      ? hidden.filter((v: number) => v !== i + 1)
                      : [...hidden, i + 1],
                  )
                }
              />
              {x[0]}
            </label>
          ))}
        </div>
      </details>
    </>
  );
}
export function Registration({ run, go }: any) {
  const [template, pick] = useState("Retail Shop"),
    [sector, type] = useState("Retailer"),
    [channels, setChannels] = useState(templates[template][1]),
    [hidden, setHidden] = useState(templates[template][2]),
    [error, fail] = useState(""),
    [created, done] = useState<any>();
  const {
    register: field,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      plan: "Growth",
      locations: "Main",
      warehouses: "Main warehouse",
      seats: 10,
      terminals: 1,
      expiry: day(365),
      key: "",
      name: "",
      reg: "",
      owner: "owner",
      admin: "admin",
      ownerPass: "",
      adminPass: "",
      accounting: "Accrual",
      contact: "",
      industry: "",
    },
  });
  const plan = watch("plan") as keyof typeof plans,
    code = watch("key")?.toUpperCase() || "CODE";
  const choose = (key: string) => {
    pick(key);
    type(templates[key][0]);
    setChannels(templates[key][1]);
    setHidden(templates[key][2]);
  };
  const submit = handleSubmit(async (data) => {
    fail("");
    try {
      const company = await provision(
        { ...data, template, sector },
        channels,
        hidden,
      );
      if (run((_: any, r: any) => register(r, company), "Company registered"))
        done(company);
      else
        fail(
          "Check the company directory for an existing name, code or registration.",
        );
    } catch (e) {
      fail((e as Error).message);
    }
  });
  if (created)
    return (
      <section>
        <small>COMPANY REGISTERED</small>
        <h2>
          {created.name} · {created.key}
        </h2>
        <p>
          Each account must replace its own temporary password on first sign-in.
        </p>
        {created.reg[3].map((x: any) => (
          <button
            key={x.id}
            onClick={() => {
              if (
                run((d: any, r: any) => {
                  d.owner = false;
                  r.user = "";
                  r.loginHint = x.v[0];
                }, "")
              )
                go("Overview");
            }}
          >
            Sign in as {x.v[0]}
          </button>
        ))}
        <button onClick={() => done(null)}>Register another company</button>
      </section>
    );
  return (
    <section id="register-company">
      <small>NEW WORKSPACE</small>
      <h2>Register a company</h2>
      <Steps
        responsive
        size="small"
        current={watch("ownerPass") ? 2 : watch("name") ? 1 : 0}
        items={[
          { title: "Company" },
          { title: "Operations" },
          { title: "Access" },
        ]}
      />
      <form onSubmit={submit}>
        <div className="fields">
          <label>
            Business name
            <input required {...field("name")} />
          </label>
          <label>
            Company code
            <input
              required
              pattern="[A-Za-z][A-Za-z0-9]{1,14}"
              {...field("key")}
            />
          </label>
          <label>
            Registration reference
            <input required {...field("reg")} />
          </label>
          <label>
            Business contact
            <input required {...field("contact")} />
          </label>
          <label>
            Business template
            <select value={template} onChange={(e) => choose(e.target.value)}>
              {Object.keys(templates).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Business type
            <select
              value={sector}
              onChange={(e) => {
                type(e.target.value);
                setChannels(allowedChannels(e.target.value).slice(0, 1));
                setHidden([]);
              }}
            >
              {sectors.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Industry
            <input required {...field("industry")} />
          </label>
          <label>
            Package
            <select {...field("plan")}>
              {Object.keys(plans).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Renewal date
            <input type="date" min={day()} required {...field("expiry")} />
          </label>
        </div>
        <p>
          {plan} includes up to {plans[plan][0]} branches, {plans[plan][1]}{" "}
          terminals and {plans[plan][2]} employees.
        </p>
        <div className="fields">
          <label>
            Branches, comma separated
            <input required {...field("locations")} />
          </label>
          <label>
            Warehouses, comma separated
            <input required {...field("warehouses")} />
          </label>
          <label>
            POS terminals
            <input
              type="number"
              required
              min="0"
              max={plans[plan][1]}
              {...field("terminals")}
            />
          </label>
          <label>
            Employee limit
            <input
              type="number"
              required
              min="2"
              max={plans[plan][2]}
              {...field("seats")}
            />
          </label>
          <label>
            Accounting method
            <select {...field("accounting")}>
              <option>Accrual</option>
              <option>Cash</option>
            </select>
          </label>
        </div>
        <Options {...{ sector, channels, hidden, setHidden, setChannels }} />
        <h2>Owner and administrator</h2>
        <p>
          Use different demo passwords of at least eight characters with letters
          and numbers. Do not use a real password.
        </p>
        {(["owner", "admin"] as const).map((k) => (
          <div className="fields" key={k}>
            <label>
              {k === "owner" ? "Owner" : "Admin"} username
              <input required {...field(k)} />
              <small>
                {watch(k)}.{code}
              </small>
            </label>
            <label>
              Temporary password
              <input
                required
                minLength={8}
                type="password"
                autoComplete="new-password"
                {...field(k === "owner" ? "ownerPass" : "adminPass")}
              />
            </label>
          </div>
        ))}
        {error && <p role="alert">{error}</p>}
        <button className="gold" disabled={isSubmitting}>
          {isSubmitting ? "Preparing workspace…" : "Create company"}
        </button>
      </form>
    </section>
  );
}
export function Configuration({ db, run, actor }: any) {
  const [sector, type] = useState(db.sector),
    [channels, setChannels] = useState<string[]>(db.channels),
    [hidden, setHidden] = useState<number[]>(db.hidden);
  const profile = db.profile;
  return (
    <section>
      <h2>Business configuration</h2>
      <p>
        {profile.template || db.sector} · {db.reg[1][0].v[3]} ·{" "}
        {branches(db).length} branches · {db.reg[3].length} members
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = Object.fromEntries(new FormData(e.currentTarget));
          run((d: any) => {
            check(managerRole(actor), "Manager required");
            check(
              !hidden.includes(13) || !Object.keys(d.shifts).length,
              "Close open shifts before disabling POS",
            );
            check(
              !d.holds.length || !blocks(channels).concat(hidden).includes(14),
              "Release open reservations before disabling the store",
            );
            applyModel(d, sector, channels, hidden);
            Object.assign(d.profile, f);
            d.warehouses = String(f.locations)
              .split(",")
              .map((x) => x.trim())
              .filter(Boolean);
          }, "Business configuration saved");
        }}
      >
        <div className="fields">
          <label>
            Business type
            <select
              value={sector}
              onChange={(e) => {
                type(e.target.value);
                setChannels(allowedChannels(e.target.value).slice(0, 1));
              }}
            >
              {sectors.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Industry
            <input name="industry" defaultValue={profile.industry || ""} />
          </label>
          <label>
            Warehouses
            <input
              required
              name="locations"
              defaultValue={db.warehouses?.join(", ") || "Main warehouse"}
            />
          </label>
          <label>
            Accounting method
            <select name="accounting" defaultValue={profile.accounting}>
              <option>Accrual</option>
              <option>Cash</option>
            </select>
          </label>
        </div>
        <Options {...{ sector, channels, hidden, setChannels, setHidden }} />
        <button className="gold">Save business configuration</button>
      </form>
    </section>
  );
}
