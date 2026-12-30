import React, { useState as state } from "react";
import { Grid } from "./ui.jsx";
import {
  checkGrant,
  privateAccess,
  log,
  add,
  number,
  branches,
  active,
  local,
  day,
  uid,
  check,
  money,
  sum,
  round,
  release,
} from "./engine.js";
import { Invoice } from "./commerce.jsx";
export function Panel({
  m,
  screen,
  rows,
  items,
  db,
  run,
  go,
  branch,
  area,
  role,
  edit,
  next,
  select,
  reviewer,
  manager,
  can,
  author,
}) {
  const [input, type] = state(""),
    [idx, choose] = state(0),
    [other, set] = state(""),
    [date, change] = state(day()),
    [answer, reply] = state("");
  const r = rows[idx] || rows[0],
    v = r?.v || [],
    label = catalog[m - 1][3].split(", ")[screen],
    id = m * 10 + screen;
  const data = (k) => local(db.reg[k], branch),
    sales = local(db.sales, branch);
  const table = (heads, lines) => (
    <Grid heads={heads.split("|")} rows={lines} />
  );
  const jump = (text, target) => (
    <button className="dark" onClick={() => go(target)}>
      {text}
    </button>
  );
  const form = (j) => (
    <button onClick={() => edit(j)}>
      {catalog[m - 1][4 + j].split(":")[0]}
    </button>
  );
  const review = () => (
    <button onClick={() => next("Review")}>
      Review requests · {items.filter((x) => x.status === "Submitted").length}
    </button>
  );
  const reports = () => (
    <button onClick={() => next("Reports")}>View reports</button>
  );
  const field = (title, t = "text") => (
    <label>
      {title}{" "}
      <input type={t} value={input} onChange={(e) => type(e.target.value)} />
    </label>
  );
  const selectRow = rows.length ? (
    <select
      aria-label="Choose record"
      value={idx}
      onChange={(e) => choose(+e.target.value)}
    >
      {rows.map((x, k) => (
        <option key={x.id} value={k}>
          {x.v[0]} · {x.id}
        </option>
      ))}
    </select>
  ) : (
    <span>No records in this branch.</span>
  );
  const inspect = () => (
    <>
      <div className="row">
        {selectRow}
        {r && <button onClick={() => select(r.id)}>Inspect record</button>}
      </div>
      {r && (
        <div className="facts">
          {v.map((x, i) => (
            <div key={i}>
              <small>{catalog[m - 1][6].split(",")[i]}</small>
              <strong>{x}</strong>
            </div>
          ))}
        </div>
      )}
    </>
  );
  const logs = (match) =>
    table(
      "Event|Actor|Action|Reference",
      data(29)
        .filter((x) => match.test(x.v[2]))
        .slice(0, 10)
        .map((x) => x.v.slice(0, 4)),
    );
  const sub = (f, text = "Apply") => (
    <button
      className="gold"
      disabled={!reviewer}
      title={"Requires " + catalog[m - 1][11]}
      onClick={() =>
        run((d) => {
          f(d);
          log(d, role, label, text, area);
        }, text + " saved")
      }
    >
      {text}
    </button>
  );
  const actions = (...children) => <div className="row">{children}</div>;
  const list = (predicate) =>
    table(
      "Reference|Name|State|Details",
      rows
        .filter(predicate)
        .map((x) => [
          x.id,
          x.v[0],
          x.v[5],
          <button onClick={() => select(x.id)}>Inspect</button>,
        ]),
    );
  const asset = () =>
    table(
      "Vehicle|Service|Licence|Insurance",
      rows.map((x) => [x.v[0], x.service || x.v[2], x.v[3], x.v[4]]),
    );
  const shift = db.shifts[area];
  const orders = sales.filter((x) => x.channel === "Retail store");
  const panel = () => {
    switch (id) {
      case 10:
        return actions(
          jump("Register or switch company", "Companies"),
          form(0),
        );
      case 11:
        return (
          <>
            <p>
              {db.name} · {db.profile.registration || "Sample registration"} ·
              Ownership {db.reg[1][0].v[2]}
            </p>
            {review()}
          </>
        );
      case 12:
        return (
          <>
            {inspect()}
            {form(1)}
          </>
        );
      case 13:
        return (
          <>
            <div className="brandPreview">
              <b>{db.name}</b>
              <p>
                {db.profile.contact || "Company receipt"} ·{" "}
                {db.settings[1]?.["receipt footer"] || "Thank you"}
              </p>
            </div>
            {jump("Inspect retail store", "Retail store")}
          </>
        );
      case 20:
        return (
          <div className="facts">
            {rows.map((x) => (
              <div key={x.id}>
                <small>
                  {x.v[2]} · {x.v[5]}
                </small>
                <strong>{x.v[0]}</strong>
                {x.address || x.v[1]}
              </div>
            ))}
          </div>
        );
      case 21:
        return inspect();
      case 22:
        return (
          <>
            {form(1)}
            {table(
              "Branch|Device|Register|Shift",
              local(db.devices, branch).map((x) => [
                x.branch,
                x.device,
                x.register,
                x.group,
              ]),
            )}
          </>
        );
      case 23:
        return (
          <>
            {table(
              "Outlet|Hours|Next closure",
              rows.map((x) => [x.v[0], x.v[4], x.holiday || "—"]),
            )}
            {actions(
              selectRow,
              <input
                aria-label="Closed date"
                type="date"
                value={date}
                onChange={(e) => change(e.target.value)}
              />,
              sub((d) => {
                d.reg[2].find((x) => x.id === r.id).holiday = date;
              }, "Mark holiday"),
            )}
          </>
        );
      case 30:
        return actions(form(0), form(1));
      case 31:
        return review();
      case 32:
        return logs(/sign-in|Sign out|Session|device/i);
      case 33:
        return (
          <>
            {inspect()}
            {actions(
              form(1),
              sub((d) => {
                check(r, "Choose member");
                d.reg[3].find((x) => x.id === r.id).v[3] = "Recovery requested";
              }, "Request recovery"),
            )}
          </>
        );
      case 40:
        return actions(form(0), jump("Account access", "Access preview"));
      case 41:
        return form(1);
      case 42:
        return (
          <>
            {actions(
              field("Role or identity"),
              <select
                aria-label="Action"
                value={other}
                onChange={(e) => set(e.target.value)}
              >
                <option value="">Choose action</option>
                <option>B2B browse</option>
                <option>Discount</option>
                <option>Export</option>
              </select>,
            )}
            <p>
              {input && other
                ? (
                    other === "B2B browse"
                      ? input.toLowerCase() === "owner" && privateAccess(db)
                      : rows.some(
                          (x) =>
                            x.v[0] === input &&
                            x.v[2] === other &&
                            x.v[4] === "Allow",
                        ) &&
                        !rows.some(
                          (x) =>
                            x.v[0] === input &&
                            x.v[2] === other &&
                            x.v[4] === "Deny",
                        )
                  )
                  ? "Allowed within scope"
                  : "Denied"
                : "Select a role and action to test."}
            </p>
          </>
        );
      case 43:
        return logs(/Deny|Allow|settings|policy/i);
      case 50:
        return actions(
          jump("Classify during registration", "Companies"),
          form(0),
        );
      case 51:
        return (
          <p>
            {db.sector} · Active models · {db.channels.join(" / ") || "None"} ·{" "}
            {privateAccess(db) ? "Owner trade allowed" : "Public channels only"}
          </p>
        );
      case 52:
        return actions(form(1), review());
      case 53:
        return table(
          "Channel|Preview",
          [
            "B2B Buy",
            "B2B Sell",
            "B2C",
            "D2C",
            "C2C",
            "C2B",
            "B2G",
            "G2C",
            "G2B",
          ].map((x) => [x, active(db, x) ? "Enabled" : "Unavailable"]),
        );
      case 60:
        return actions(form(0), form(1));
      case 61:
        return inspect();
      case 62:
        return table(
          "SKU|Channel|Price|Start|End",
          local(db.offers, branch).map((x) => [
            x.sku,
            x.channel,
            x.price,
            x.start,
            x.end,
          ]),
        );
      case 63:
        return actions(
          jump("Public catalogue", "Retail store"),
          jump("Manage publishing", 13),
        );
      case 70:
        return actions(form(0), form(1));
      case 71:
        return table(
          "SKU|In / out|Held|Blocked|Available|Reference",
          local(db.moves, branch).map((x) => [
            x.sku,
            x.n,
            x.hold,
            x.block,
            x.remaining,
            x.ref,
          ]),
        );
      case 72:
        return table(
          "Hold|Branch|Units|Release",
          local(db.holds, branch).map((h) => [
            h.id,
            h.branch,
            sum(Object.values(h.cart)),
            sub((d) => release(d, h), "Release"),
          ]),
        );
      case 73:
        return table(
          "SKU|Recorded|Counted|Difference",
          rows.map((x) => [x.v[0], x.v[1], x.count ?? "—", x.variance ?? "—"]),
        );
      case 80:
        return table(
          "Source|Destination|Units sent|Outstanding",
          rows.map((x) => x.v.slice(1, 4).concat(x.v[5])),
        );
      case 81:
        return list((x) => x.v[5] > 0);
      case 82:
        return actions(form(0), jump("Wholesale fulfilment", 10));
      case 83:
        return actions(form(1), reports());
      case 90:
        return actions(form(0), review());
      case 91:
        return (
          <>
            {manager && db.owner && can(15) ? (
              table(
                "Supplier|SKU|Qty|Rate",
                data(15)
                  .filter((x) => x.v[5] === "Offered")
                  .sort((x, y) => x.v[3] - y.v[3])
                  .map((x) => [x.v[1], x.sku, x.v[2], x.v[3]]),
              )
            ) : (
              <p>Negotiated supplier rates require verified ownership.</p>
            )}
            {table(
              "Supplier|PO|Cost|Received",
              rows.map((x) => [x.v[1], x.v[0], money(x.cost), x.v[3]]),
            )}
          </>
        );
      case 92:
        return (
          <>
            {inspect()}
            {table(
              "PO|GRN|Ordered packs received|Base units",
              local(db.purchases, branch).map((x) => [
                x.po,
                x.id,
                x.n,
                x.units ?? x.n,
              ]),
            )}
          </>
        );
      case 93:
        return (
          <>
            {form(1)}
            {list((x) => x.v[5] !== 0)}
          </>
        );
      case 100:
        return actions(form(0), form(1));
      case 101:
        return review();
      case 102:
        return table(
          "Supplier|Expiry|State",
          rows.map((x) => [
            x.v[0],
            x.v[4],
            x.v[4] < day() ? "Expired" : x.v[5],
          ]),
        );
      case 103:
        return reports();
      case 110:
        return (
          <>
            {actions(form(0), form(1))}
            {table(
              "Trade ID|Buyer|SKU × units|Status",
              rows
                .filter((x) => x.buyer)
                .map((x) => [
                  x.v[0],
                  x.v[1],
                  x.lines.map((l) => l.sku + " × " + l.q).join(", "),
                  x.v[5],
                ]),
            )}
          </>
        );
      case 111:
        return table(
          "SKU|MOQ|Pack multiple|Rate",
          data(6).map((x) => [
            x.v[0],
            number(db, 11, "MOQ", 10),
            number(db, 11, "pack size", 1),
            money(x.trade),
          ]),
        );
      case 112:
        return list((x) => x.v[5] === "Reserved");
      case 113:
        return list((x) => !["Dispatched", "Cancelled"].includes(x.v[5]));
      case 120:
        return actions(form(0), form(1));
      case 121:
        return table(
          "Order|Date|Channel|Stage",
          sales.map((s) => [s.id, s.date, s.channel, s.stage]),
        );
      case 122: {
        const s = sales.find((x) => x.id === v[0]);
        return (
          <>
            {selectRow}
            {r && !answer && (
              <button onClick={() => reply("print")}>Preview invoice</button>
            )}
            {r && answer && (
              <Invoice
                db={db}
                close={() => reply("")}
                sale={
                  s || {
                    id: v[0],
                    date: r.date,
                    client: v[1],
                    branch: r.branch,
                    total: v[2],
                    paid: v[3],
                    due: v[4],
                    deadline: v[5],
                    refunds: r.refunds,
                    lines: r.lines || [],
                    method: "Credit",
                  }
                }
              />
            )}
          </>
        );
      }
      case 123:
        return list((x) => x.v[4] > 0);
      case 130:
        return (
          <>
            <p>
              {shift
                ? shift.id +
                  " · " +
                  shift.operator +
                  " · " +
                  money(shift.opening)
                : "Closed"}{" "}
              · {area}
            </p>
            {actions(form(0), form(1))}
          </>
        );
      case 131:
        return jump("Open till", "Point of sale");
      case 132:
        return table(
          "Cart|Items|Location",
          local(db.holds, branch)
            .filter((h) => !h.web)
            .map((x) => [x.id, sum(Object.values(x.cart)), x.branch]),
        );
      case 133:
        return table(
          "Register|Expected cash|Cashless",
          Object.entries(db.shifts)
            .filter(([k]) => branch === "All branches" || k === branch)
            .map(([k, s]) => [
              k,
              money(
                s.opening +
                  sum(
                    sales
                      .filter(
                        (x) => x.shift === s.id && x.stage !== "Cancelled",
                      )
                      .map((x) => x.cash),
                  ),
              ),
              money(
                sum(
                  sales
                    .filter((x) => x.shift === s.id && x.stage !== "Cancelled")
                    .map((x) => x.total - x.cash),
                ),
              ),
            ]),
        );
      case 140:
        return jump("Preview public catalogue", "Retail store");
      case 141:
        return actions(form(0), review());
      case 142:
        return table(
          "Order|Value|Stage|Action",
          orders.map((s) => [
            s.id,
            money(s.total),
            s.stage,
            ["Confirmed", "Dispatched"].includes(s.stage) &&
              sub(
                (d) => {
                  const order = d.sales.find((x) => x.id === s.id);
                  if (s.stage === "Dispatched") order.delivered = day();
                  order.stage =
                    s.stage === "Confirmed" ? "Dispatched" : "Delivered";
                },
                s.stage === "Confirmed" ? "Dispatch" : "Deliver",
              ),
          ]),
        );
      case 143:
        return (
          <>
            {form(1)}
            {table(
              "Date|Zone|Remaining",
              local(db.orders, branch).map((s) => [
                s.date,
                s.zone,
                s.capacity - s.used,
              ]),
            )}
          </>
        );
      case 150:
        return (
          <p>
            Owner verified · {db.channels.join(", ")} · Connections{" "}
            {db.connections.join(", ") || "None"}
          </p>
        );
      case 151:
        return actions(
          jump("Open supplier store", "Owner trade"),
          jump("Manage connections", 9),
        );
      case 152:
        return actions(form(0), form(1));
      case 153:
        return inspect();
      case 160:
        return actions(form(0), form(1));
      case 161:
        return inspect();
      case 162:
        return table(
          "Customer|Agent|Next contact",
          rows.map((x) => [x.v[0], x.v[3], x.v[5]]),
        );
      case 163:
        return logs(/consent/i);
      case 170:
        return (
          <>
            <h2>{db.points} pts · S. Perera</h2>
            {jump("Redeem at checkout", "Point of sale")}
          </>
        );
      case 171:
        return form(0);
      case 172:
        return (
          <>
            {actions(
              field("Settled order"),
              sub((d) => {
                const s = d.sales.find(
                  (x) => x.id === input && x.client === "S. Perera",
                );
                check(
                  s && s.total > 0 && !s.referred,
                  "Use a qualifying unclaimed member order",
                );
                s.referred = true;
                d.points += 10;
                add(
                  d,
                  17,
                  ["S. Perera", "Referral " + input, 10, 0, 0, d.points],
                  s.branch,
                );
              }, "Credit demo referral"),
            )}
            <p>Sample campaign · 10 points once per settled member order</p>
          </>
        );
      case 173:
        return actions(form(1), review());
      case 180:
        return actions(form(0), form(1));
      case 181:
        return list((x) => x.bom);
      case 182:
        return inspect();
      case 183:
        return list((x) => x.v[5] === "Hold");
      case 190:
        return (
          <h2>
            Trial balance difference ·{" "}
            {money(sum(rows.map((x) => x.v[2] - x.v[3])))}
          </h2>
        );
      case 191:
        return actions(form(0), form(1));
      case 192:
        return (
          <>
            <p>Locked periods · {db.closed.join(", ") || "None"}</p>
            {actions(
              <input
                type="month"
                aria-label="Posting month"
                value={date.slice(0, 7)}
                onChange={(e) => change(e.target.value)}
              />,
              sub((d) => {
                check(
                  date && sum(rows.map((r) => r.v[2] - r.v[3])) === 0,
                  "Check trial balance",
                );
                d.closed = [...new Set([...d.closed, date.slice(0, 7)])];
              }, "Lock period"),
            )}
          </>
        );
      case 193:
        return reports();
      case 200:
        return actions(form(0), form(1));
      case 201:
        return list((x) => x.v[5] !== "Matched");
      case 202:
        return list((x) => x.v[5] === "Matched");
      case 203:
        return jump("Open return cases", 25);
      case 210:
        return form(0);
      case 211:
        return table(
          "Employee|Name|Hours|Leave",
          rows
            .filter((x) => x.v[1] === "Roster")
            .map((x) => [x.v[0], x.name, x.v[2], x.leave || 0]),
        );
      case 212:
        return list((x) => x.v[1] === "Roster" && x.v[2] === 0);
      case 213:
        return actions(form(1), review());
      case 220:
        return actions(form(0), form(1));
      case 221:
        return table(
          "Trip|Date|Driver|Vehicle|Reassignment history",
          rows.map((x) => [
            x.v[0],
            x.due || x.date,
            x.v[1],
            x.vehicle || "Unassigned",
            x.assignments?.map((a) => a.from + " → " + a.to).join(", ") || "—",
          ]),
        );
      case 222:
        return list((x) => x.v[2] > x.v[3] + x.v[4]);
      case 223:
        return list((x) => x.v[4] > 0 && !x.retry);
      case 230:
        return actions(form(0), form(1));
      case 231:
        return asset();
      case 232:
        return list((x) => x.v[3] < day(30) || x.v[4] < day(30));
      case 233:
        return logs(/vehicle|workshop|service/i);
      case 240:
        return actions(form(0), form(1));
      case 241:
        return table(
          "Partner|Territory|Agreement|Share totals",
          rows.map((x) => [
            x.v[0],
            x.v[1],
            x.expiry || "—",
            x.sharing ? "Yes" : "No",
          ]),
        );
      case 242:
        return jump("Create supply order", 10);
      case 243:
        return reports();
      case 250:
        return table(
          "Campaign|Start|End|Status",
          rows
            .filter((x) => !x.coupon)
            .map((x) => [x.v[0], x.start || "—", x.end || "—", x.v[5]]),
        );
      case 251:
        return actions(form(0), form(1));
      case 252:
        return (
          <p>
            Eligible audience ·{" "}
            {data(16).filter((r) => r.v[4] === "Yes").length} opted-in contacts.
            Preview delivery from an active campaign to rebuild the audience. No
            messages are sent.
          </p>
        );
      case 253:
        return reports();
      case 260:
        return list((x) => x.v[4] === "Inspect");
      case 261:
        return form(0);
      case 262:
        return actions(form(1), review());
      case 263:
        return table(
          "Case|Date|Outcome|Credit",
          rows.map((x) => [x.v[0], x.date, x.v[4], money(x.v[5])]),
        );
      case 270:
        return manager ? jump("Sales dashboard", "Overview") : reports();
      case 271:
        return (
          <div className="row">
            {catalog.map(
              (c, i) =>
                can(i + 1) && (
                  <button key={i} onClick={() => go(i)}>
                    {c[0]} · {c[8].split(", ").length}
                  </button>
                ),
            )}
          </div>
        );
      case 272:
        return actions(form(0), form(1));
      case 273:
        return logs(/export/i);
      case 280:
        return (
          <>
            {actions(
              field("Ask about sales, stock or returns"),
              <button
                className="dark"
                onClick={() => {
                  const ask = input.toLowerCase();
                  reply(
                    /payroll|salary|private|other|tenant|wholesale|b2b/.test(
                      ask,
                    )
                      ? "Outside permitted scope"
                      : /stock|reorder/.test(ask)
                        ? "Below 10 units · " +
                          (data(7)
                            .filter((x) => x.v[5] < 10)
                            .map((x) => x.v[0])
                            .join(", ") || "None")
                        : /sales|revenue/.test(ask)
                          ? "Recorded sales · " +
                            money(
                              sum(sales.map((x) => x.total - (x.refunds || 0))),
                            )
                          : /return/.test(ask)
                            ? "Return cases · " + data(26).length
                            : "Try “stock”, “sales” or “returns”.",
                  );
                }}
              >
                Check local data
              </button>,
            )}
            <p>
              {answer ||
                "Local rule-based answers only. No AI service is connected."}
            </p>
          </>
        );
      case 281:
        return table("Source|Scope|Rows", [
          ["Sales", branch, sales.length],
          ["Stock", branch, data(7).length],
          ["Returns", branch, data(26).length],
        ]);
      case 282:
        return table(
          "SKU|Available|Suggested units",
          data(7)
            .filter((x) => x.v[5] < 10)
            .map((x) => [x.v[0], x.v[5], 20 - x.v[5]]),
        );
      case 283:
        return actions(form(0), form(1));
      case 290:
        return (
          <p>
            {rows.length} events and requests · Review activity and source
            references below.
          </p>
        );
      case 291:
        return actions(form(0), review());
      case 292:
        return (
          <>
            {form(1)}
            {table(
              "Ticket|Expiry|State|Test",
              rows
                .filter((x) => x.until)
                .map((x) => [
                  x.v[3],
                  new Date(x.until).toLocaleString(),
                  x.v[4] === "Ended"
                    ? "Ended"
                    : Date.now() >= x.until
                      ? "Expired"
                      : "Active",
                  <button
                    disabled={!reviewer}
                    onClick={() => run((d) => checkGrant(d, x.id), String)}
                  >
                    Check grant
                  </button>,
                ]),
            )}
          </>
        );
      case 293:
        return (
          <p>
            Use the scoped CSV export on the audit register. Evidence includes
            event references only.
          </p>
        );
      case 300:
        return (
          <div className="row">
            {catalog.map(
              (c, i) =>
                can(i + 1) && (
                  <button
                    key={i}
                    onClick={() => (i === 29 ? next("Settings") : go(i))}
                  >
                    {c[0]}
                  </button>
                ),
            )}
          </div>
        );
      case 301:
        return actions(form(0), form(1));
      case 302:
        return table(
          "Branch|Parent limit|Effective discount %",
          branches(db).map((k) => [
            k,
            number(db, 13, "Discount ceiling", 5),
            Math.min(
              number(db, 13, "Discount ceiling", 5),
              rows.find((x) => x.v[1] === k)?.v[4] ?? 100,
            ),
          ]),
        );
      case 303:
        return table(
          "Revision|Module|Reviewer|Date",
          db.history.map((x) => [x.id, catalog[x.i][0], x.role, x.date]),
        );
    }
  };
  return (
    <div className="screen">
      <div className="row spread">
        <h2>{label}</h2>
        <small>{role}</small>
      </div>
      {panel()}
    </div>
  );
}
