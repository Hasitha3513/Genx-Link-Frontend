import { Brand } from "../experience/Brand";
import React, { useState } from "react";
import { Grid } from "../../ui.jsx";
import {
  branches,
  day,
  check,
  log,
  local,
  post,
  uid,
  partnerRows,
  number,
  money,
} from "../../engine.js";
import { BarChart, Bar, Tooltip, XAxis, YAxis } from "recharts";
import { Configuration } from "./Registration";
export function Partner({ db, actor, run, alert }: any) {
  const [ref, pick] = useState("");
  const role = actor.v[2],
    b = actor.v[1],
    who = actor.employee;
  const module = role === "Driver" ? 22 : role === "Supplier" ? 9 : 24;
  const visible = !db.hidden.includes(module);
  const supplier = local(db.reg[10], b).some(
    (x: any) => x.v[0] === who && x.v[5] === "Active",
  );
  const rows = local(db.reg[module], b).filter(
    (x: any) => x.v[1] === who && (module !== 9 || supplier),
  );
  const current = rows.find((x: any) => x.id === ref);
  return (
    <main className="body">
      <div className="row spread">
        <Brand size="small" />
        <strong>
          {db.name} · {b}
        </strong>
        <button
          onClick={() =>
            run(
              (_: any, r: any) => {
                r.user = "";
              },
              "",
              "Sign out",
            )
          }
        >
          Sign out
        </button>
      </div>
      {alert}
      <small>{who}</small>
      <h1>
        {role === "Driver"
          ? "Delivery portal"
          : role === "Supplier"
            ? "Supplier portal"
            : "Partner statements"}
      </h1>
      {!visible ? (
        <p>This workspace is disabled.</p>
      ) : role === "Franchise" ? (
        <section>
          <Grid
            heads={["Partner", "Period", "Net sales", "Royalty", "Reference"]}
            rows={partnerRows(db, actor)}
          />
        </section>
      ) : role === "Driver" ? (
        <section>
          <Grid
            heads={[
              "Trip",
              "Vehicle",
              "Delivered",
              "Failed",
              "Remaining",
              "Action",
            ]}
            rows={rows.map((r: any) => [
              r.v[0],
              r.vehicle || "Awaiting vehicle",
              r.v[3],
              r.v[4],
              r.v[2] - r.v[3] - r.v[4],
              <button
                disabled={r.v[2] <= r.v[3] + r.v[4]}
                onClick={() => pick(r.id)}
              >
                Record stop
              </button>,
            ])}
          />
          {current && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = Object.fromEntries(new FormData(e.currentTarget));
                if (
                  run((d: any) => {
                    post(d, {
                      i: 21,
                      form: 1,
                      branch: b,
                      id: uid(),
                      data: { trip: current.v[0], ...f },
                    });
                    log(d, who, "Stop recorded", ref, b);
                  }, "Stop recorded")
                )
                  pick("");
              }}
            >
              <div className="fields">
                <label>
                  Outcome
                  <select name="outcome">
                    <option>Delivered</option>
                    <option>Failed</option>
                  </select>
                </label>
                <label>
                  Proof reference
                  <input required name="proof" />
                </label>
                <label>
                  Cash received
                  <input
                    type="number"
                    min={0}
                    required
                    name="cash"
                    defaultValue={0}
                  />
                </label>
              </div>
              <button className="gold">Save stop</button>
            </form>
          )}
        </section>
      ) : (
        <section>
          <Grid
            heads={[
              "Purchase order",
              "SKU",
              "Ordered",
              "Received",
              "Due",
              "Confirmation",
            ]}
            rows={rows.map((r: any) => [
              r.v[0],
              r.sku || "Mixed",
              r.v[2],
              r.v[3],
              r.due || "—",
              r.confirmed || (
                <button
                  disabled={r.v[2] <= r.v[3]}
                  onClick={() =>
                    run((d: any) => {
                      const x = d.reg[9].find((x: any) => x.id === r.id);
                      check(x.v[1] === who && !x.confirmed, "Check supplier");
                      x.confirmed = day();
                      log(d, who, "Supplier confirmed", r.v[0], b);
                    }, "Confirmation recorded")
                  }
                >
                  Confirm PO
                </button>
              ),
            ])}
          />
        </section>
      )}
    </main>
  );
}
export function Owner(ctx: any) {
  const { db, go, can } = ctx,
    rows = branches(db).map((name: string) => ({
      name,
      available: local(db.reg[7], name).reduce(
        (a: number, x: any) => a + x.v[5],
        0,
      ),
      sales: local(db.sales, name).reduce(
        (a: number, x: any) => a + x.total - (x.refunds || 0),
        0,
      ),
    }));
  return (
    <>
      <small>OWNER PORTAL · {db.key}</small>
      <h1>{db.name}</h1>
      <section>
        <div className="row spread">
          <h2>Branch performance</h2>
          <button onClick={() => go("Access preview")}>Manage access</button>
        </div>
        <div className="scroll">
          <BarChart
            width={Math.max(330, rows.length * 100)}
            height={180}
            data={rows}
          >
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Bar
              dataKey="sales"
              name="Sales · LKR"
              fill="#108477"
              radius={[6, 6, 0, 0]}
            />
          </BarChart>
        </div>
        <Grid
          heads={["Branch", "Sales", "Available stock"]}
          rows={rows.map((x: any) => [x.name, money(x.sales), x.available])}
        />
      </section>
      <section>
        <h2>Plan & usage</h2>
        <p>
          {db.reg[1][0].v[3]} · Renewal {db.reg[1][0].v[4]} · {db.reg[3].length}{" "}
          accounts · {db.devices.length} devices
        </p>
        <Grid
          heads={["Invoice", "Period", "Amount", "Status"]}
          rows={(db.billing || []).map((x: any) => [
            x.id,
            x.start + " – " + x.end,
            money(x.amount),
            x.state,
          ])}
        />
      </section>
      <Configuration {...ctx} />
    </>
  );
}
export function Connections({ db, run, root, actor }: any) {
  const [channel, filter] = useState("All");
  const links = (db.relations || []).filter(
    (x: any) => db.owner || !x.channel.startsWith("B2B"),
  );
  const kinds: Record<string, string> = {
    "B2B Buy": "Wholesale supplier",
    "B2B Sell": "Wholesale buyer",
    B2C: "Retail customer",
    D2C: "Direct customer",
    C2C: "Individual trader",
    C2B: "Independent provider",
    G2B: "Business recipient",
    G2C: "Citizen",
    B2G: "Public agency",
  };
  return (
    <>
      <small>BUSINESS ECOSYSTEM</small>
      <h1>Connections</h1>
      <section>
        <h2>Channel directory</h2>
        <div className="row">
          {["All", ...db.channels].map((c) => (
            <button
              key={c}
              className={channel === c ? "dark" : ""}
              onClick={() => filter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <Grid
          tools
          heads={[
            "Channel",
            "Relationship",
            "Partner",
            "Reference",
            "Status",
            "Action",
          ]}
          rows={links
            .filter((x: any) => channel === "All" || channel === x.channel)
            .map((x: any) => [
              x.channel,
              kinds[x.channel],
              x.partner,
              x.ref,
              !db.channels.includes(x.channel) ? "Disabled" : x.state,
              <button
                disabled={
                  !db.channels.includes(x.channel) || x.state === "Revoked"
                }
                onClick={() =>
                  run((d: any, r: any) => {
                    const y = d.relations.find((t: any) => t.id === x.id);
                    const activate = y.state === "Pending";
                    if (y.channel.startsWith("B2B")) {
                      check(
                        d.owner &&
                          d.reg[1][0].v[2] === "Verified" &&
                          (!d.ownerExpiry || d.ownerExpiry >= day()),
                        "Verified owner required",
                      );
                      const seller = r.tenants.find(
                        (t: any) => t.name === y.partner,
                      );
                      if (activate)
                        check(
                          seller &&
                            seller.key !== d.key &&
                            seller.status === "Active" &&
                            seller.channels.includes(
                              y.channel === "B2B Buy" ? "B2B Sell" : "B2B Buy",
                            ),
                          "Choose a compatible company by its exact name",
                        );
                      if (y.channel === "B2B Buy")
                        d.connections = activate
                          ? [...new Set([...d.connections, y.partner])]
                          : d.connections.filter(
                              (n: string) => n !== y.partner,
                            );
                    }
                    y.state = activate ? "Active" : "Revoked";
                    log(d, actor.v[0], y.state, y.id);
                  }, "Connection updated")
                }
              >
                {x.state === "Pending" ? "Activate" : "Revoke"}
              </button>,
            ])}
        />
      </section>
      <section>
        <h2>New connection</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f: any = Object.fromEntries(new FormData(form));
            if (
              run((d: any) => {
                check(
                  d.channels.includes(f.channel) &&
                    f.partner.trim() &&
                    f.ref.trim() &&
                    !(d.relations || []).some(
                      (x: any) =>
                        x.state !== "Revoked" &&
                        x.partner === f.partner.trim() &&
                        x.channel === f.channel,
                    ),
                  "Check channel, name and duplicate relationship",
                );
                (d.relations ??= []).unshift({
                  ...f,
                  partner: f.partner.trim(),
                  id: uid(),
                  state: "Pending",
                });
                log(d, actor.v[0], "Requested " + f.channel, f.ref);
              }, "Connection requested")
            ) {
              form.reset();
              filter("All");
            }
          }}
        >
          <div className="fields">
            <label>
              Relationship
              <select name="channel" required>
                {db.channels
                  .filter((x: string) => db.owner || !x.startsWith("B2B"))
                  .map((x: string) => (
                    <option key={x} value={x}>
                      {x} · {kinds[x]}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Partner name
              <input required name="partner" list="partners" />
            </label>
            <datalist id="partners">
              {db.owner &&
                root.tenants
                  .filter(
                    (t: any) =>
                      t.key !== db.key && t.channels.includes("B2B Sell"),
                  )
                  .map((t: any) => <option key={t.key}>{t.name}</option>)}
            </datalist>
            <label>
              Reference
              <input required name="ref" />
            </label>
          </div>
          <button className="gold">Request connection</button>
        </form>
      </section>
      <Configuration db={db} run={run} actor={actor} />
    </>
  );
}
