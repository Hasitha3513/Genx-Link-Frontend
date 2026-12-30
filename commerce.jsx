import { cancelQueued, queueSale, syncSale } from "./controls.js";
import { suppliers, offerView, placeTrade } from "./trade.js";
import React, { useState as state } from "react";
import {
  Plus,
  Minus,
  ShoppingBag,
  ShoppingCart,
  Printer,
  Receipt,
  Box,
  Clock,
  Trash2,
  ScanBarcode,
} from "lucide-react";
import { Grid } from "./ui.jsx";
import {
  money,
  sum,
  number,
  policy,
  branches,
  check,
  balance,
  product,
  day,
  move,
  uid,
  pricing,
  checkout,
  release,
  log,
  round,
  active,
} from "./engine.js";
export function Invoice({ sale: s, db, close }) {
  return (
    <section
      className={"invoice " + (db.profile.layout || "Classic")}
      style={{ borderTop: "5px solid " + (db.profile.accent || "#108478") }}
    >
      <div className="row spread">
        <h2>{db.profile.brand || db.name}</h2>
        <div className="row">
          <button onClick={() => window.print()}>
            <Printer /> Print
          </button>
          <button onClick={close}>Close</button>
        </div>
      </div>
      <small>
        {s.channel === "Owner trade"
          ? "PURCHASE ORDER"
          : s.method === "Credit"
            ? "INVOICE"
            : "RECEIPT"}{" "}
        · {s.id}
      </small>
      <p>
        {s.voucherValue > 0 ? "Voucher " + money(s.voucherValue) + " · " : ""}
        {s.supplier && s.supplier + " · "}
        {s.date} · {s.branch} · {s.client} · {s.method}
      </p>
      <Grid
        heads={["Item", "Qty", "Rate", "Amount"]}
        rows={s.lines.map((l) => [
          l.name || l.sku,
          l.q,
          money(l.price),
          money(l.price * l.q),
        ])}
      />
      <p>
        Discount {s.rate || 0}% · Delivery {money(s.fee || 0)} · Points used{" "}
        {s.redeem || 0} · Refunded {money(s.refunds || 0)}
      </p>
      <h2>Total {money(s.total)}</h2>
      {s.due !== undefined && (
        <p>
          Paid {money(s.paid)} · Outstanding {money(s.due)} · Due {s.deadline}
        </p>
      )}
      <p>
        {db.profile.registration} {db.profile.contact}
      </p>
      <p>
        {db.profile.footer ||
          policy(db, 2, "receipt footer", "Thank you for shopping with us.")}
      </p>
    </section>
  );
}
export function Commerce({
  channel,
  permission,
  db: tenant,
  shopper = "Local shopper",
  root,
  run,
  branch,
  manager,
  go,
}) {
  const web = channel === "Retail store",
    pos = channel === "Point of sale",
    trade = channel === "Owner trade";
  const [b, location] = state(
      branch === "All branches" ? branches(tenant)[0] : branch,
    ),
    [cart, set] = state({}),
    [q, search] = state(""),
    [cat, filter] = state("All categories"),
    [held, pick] = state(""),
    [receipt, print] = state(null),
    [method, tender] = state(pos ? "Cash" : trade ? "Purchase order" : "Card"),
    [cash, split] = state(""),
    [discount, cut] = state(0),
    [coupon, apply] = state(""),
    [redeem, use] = state(0),
    [client, who] = state(web ? shopper : trade ? tenant.name : "Guest"),
    [slot, choose] = state(""),
    [ref, reference] = state(""),
    [model, ecosystem] = state("All products");
  const partners = trade ? suppliers(root, tenant) : [],
    [supplier, selectSupplier] = state(""),
    seller = partners.find((x) => x.key === supplier) || partners[0],
    [token, newToken] = state(uid);
  const db = trade
    ? seller
      ? offerView(tenant, seller, b)
      : { ...tenant, connections: [], reg: { ...tenant.reg, 6: [] } }
    : tenant;
  const shift = db.shifts[b],
    moq = trade
      ? Math.max(
          1,
          number(db, 11, "MOQ", 10),
          seller ? number(seller, 11, "MOQ", 10) : 1,
        )
      : 1;
  const rows = db.reg[6]
    .filter((p) => p.branch === b && p.v[5] !== "Archived")
    .map((p) => {
      const sku = p.v[0],
        r = balance(db, sku, b),
        offer = db.reg[14].find((x) => x.sku === sku && x.branch === b);
      const l = pricing(db, b, channel, { [sku]: 1 }).lines[0];
      return {
        ...l,
        barcode: p.v[2],
        unit: p.v[3],
        category: p.category,
        kind: offer?.channel,
        avail: trade
          ? r.v[5]
          : r.v[5] +
            (held && web
              ? Number(db.holds.find((h) => h.id === held)?.cart[sku] || 0)
              : 0),
      };
    })
    .filter(
      (p) => p.valid && (!web || model === "All products" || p.kind === model),
    );
  const view = rows.filter(
    (p) =>
      (cat === "All categories" || p.category === cat) &&
      [p.sku, p.name, p.barcode]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const args = {
    token,
    channel,
    b,
    cart,
    discount,
    coupon,
    redeem: +redeem,
    cash,
    method,
    client,
    held,
    slot,
    ref,
  };
  const { lines, total, rate, subtotal, fee, voucher } = pricing(
    db,
    b,
    channel,
    cart,
    discount,
    coupon,
    +redeem,
    !!slot,
  );
  const clear = () => {
    set({});
    newToken(uid());
    pick("");
    cut(0);
    apply("");
    split("");
    use(0);
    choose("");
    reference("");
  };
  const addItem = (sku, n) => {
    if (held && web) return;
    const next = (cart[sku] || 0) + n;
    set({ ...cart, [sku]: next < moq ? 0 : next });
  };
  const hold = () => {
    if (
      run(
        (d) => {
          if (pos)
            check(
              permission(13, "Create", total, b),
              "Cart outside your permission or transaction limit",
            );
          const id = uid();
          if (web)
            for (const [k, n] of Object.entries(cart)) move(d, k, b, 0, id, n);
          d.holds.push({
            id,
            cart,
            web,
            shopper,
            channel,
            branch: b,
            until: Date.now() + 60000 * number(d, 14, "hold duration", 15),
          });
          log(d, client, "Held cart", id, b);
        },
        web ? "Items reserved" : "Cart suspended",
      )
    )
      clear();
  };
  const pay = () => {
    let result;
    if (
      run(
        (d, r) => {
          if (pos)
            check(
              permission(13, "Create", total, b),
              "Sale outside your permission or transaction limit",
            );
          result = trade
            ? placeTrade(r, d, seller?.key, args, token)
            : checkout(d, args);
        },
        trade
          ? "Purchase order sent to procurement"
          : "Payment recorded locally",
      )
    ) {
      print(result);
      clear();
    }
  };
  if (!b) return <section>Open a branch first</section>;
  const orders = db.sales.filter(
    (s) =>
      s.branch === b && s.channel === channel && (!web || s.client === shopper),
  );
  const holds = db.holds.filter(
    (h) =>
      h.channel === channel &&
      h.branch === b &&
      (!web || (h.shopper || "Local shopper") === shopper),
  );
  return (
    <>
      <div className="row spread">
        <div>
          <small>
            {web
              ? "LOCAL MARKET"
              : trade
                ? "VERIFIED BUSINESS · PRIVATE BUYING"
                : "SALES COUNTER"}
          </small>
          <h1>{web ? "Shop in " + b : channel}</h1>
        </div>
        <select
          aria-label="Shop location"
          disabled={branch !== "All branches"}
          value={b}
          onChange={(e) => {
            clear();
            location(e.target.value);
            filter("All categories");
            print(null);
          }}
        >
          {branches(db).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      {trade && (
        <section>
          <div className="row">
            <label>
              Connected supplier
              <select
                value={seller?.key || ""}
                onChange={(e) => {
                  clear();
                  selectSupplier(e.target.value);
                }}
              >
                {partners.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <p>
              {seller
                ? "Minimum " +
                  moq +
                  " per item · Receive after supplier dispatch in Procurement"
                : "Connect a verified company by its exact name in Suppliers."}
            </p>
          </div>
          <Grid
            heads={["Trade ID", "Supplier", "Units", "Fulfilment", "Order"]}
            rows={tenant.reg[9]
              .filter((r) => r.seller && r.branch === b)
              .map((r) => [
                r.v[0],
                r.v[1],
                r.v[2],
                r.grn ? "Received" : r.shipping,
                <button onClick={() => print(r.receipt)}>View PO</button>,
              ])}
          />
        </section>
      )}
      {pos && (
        <div className="row">
          <b>
            {shift
              ? "Till " +
                shift.register +
                " · " +
                shift.operator +
                " · " +
                shift.id
              : "Register closed"}
          </b>
          <button onClick={() => go(12)}>Manage shifts</button>
          {shift && <span>Opening float {money(shift.opening)}</span>}
        </div>
      )}
      {receipt && <Invoice sale={receipt} db={db} close={() => print(null)} />}
      <div className="storegrid">
        <section>
          <div className="row">
            <input
              type="search"
              aria-label="Search products"
              placeholder="Name, SKU or barcode"
              value={q}
              onChange={(e) => search(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  view.length === 1 &&
                  view[0].avail >= (cart[view[0].sku] || 0) + moq
                ) {
                  addItem(view[0].sku, moq);
                  search("");
                }
              }}
            />
            {web && (
              <select
                aria-label="Sales channel"
                value={model}
                onChange={(e) => {
                  ecosystem(e.target.value);
                  filter("All categories");
                }}
              >
                {["All products", "B2C", "D2C"]
                  .filter((v) => v === "All products" || active(db, v))
                  .map((k) => (
                    <option key={k}>{k}</option>
                  ))}
              </select>
            )}
            <select
              aria-label="Category"
              value={cat}
              onChange={(e) => filter(e.target.value)}
            >
              {["All categories", ...new Set(rows.map((p) => p.category))].map(
                (x) => (
                  <option key={x}>{x}</option>
                ),
              )}
            </select>
          </div>
          <div className="shelf">
            {view.map((p, i) => (
              <article key={p.sku}>
                <div className={"pack p" + (i % 5)}>
                  <div>
                    <small>{db.profile.brand || "GenX Link"}</small>
                    <b>{p.name.split(" ").slice(-1)}</b>
                    <span>{p.unit}</span>
                  </div>
                </div>
                <b>{p.name}</b>
                <p>
                  {p.unit} ·{" "}
                  {trade
                    ? p.avail + " available"
                    : web &&
                        policy(db, 14, "Stock display", "Status") !== "Quantity"
                      ? p.avail
                        ? "In stock"
                        : "Sold out"
                      : p.avail + " available"}
                </p>
                <div className="row spread">
                  <strong>{money(p.price)}</strong>
                  <button
                    className="gold"
                    disabled={
                      (!!held && web) ||
                      p.avail < (cart[p.sku] || 0) + (cart[p.sku] ? 1 : moq)
                    }
                    onClick={() => addItem(p.sku, cart[p.sku] ? 1 : moq)}
                  >
                    Add
                  </button>
                </div>
              </article>
            ))}
          </div>
          {!view.length && <p>No available products match these filters.</p>}
        </section>
        <section>
          <h2>
            <ShoppingCart />
            Basket · {sum(lines.map((l) => l.q))}
          </h2>
          {!lines.length && <p>Choose a product to begin.</p>}
          {lines.map((l) => (
            <div className="cartline" key={l.sku}>
              <b>{l.name}</b>
              <p>
                {l.q} × {money(l.price)}
              </p>
              <div className="row">
                <button
                  disabled={!!held && web}
                  aria-label={"Remove " + l.name}
                  onClick={() => addItem(l.sku, -1)}
                >
                  <Minus />
                </button>
                {l.q}
                <button
                  disabled={
                    (!!held && web) || l.q >= balance(db, l.sku, b).v[5]
                  }
                  aria-label={"Add " + l.name}
                  onClick={() => addItem(l.sku, 1)}
                >
                  <Plus />
                </button>
                <strong>{money(l.q * l.price)}</strong>
              </div>
            </div>
          ))}
          {pos && (
            <>
              <label>
                Customer
                <select
                  value={client}
                  onChange={(e) => {
                    who(e.target.value);
                    use(0);
                  }}
                >
                  <option>Guest</option>
                  {db.reg[16]
                    .filter((r) => r.branch === b)
                    .map((r) => (
                      <option key={r.id}>{r.v[0]}</option>
                    ))}
                </select>
              </label>
              {client === "S. Perera" && (
                <label>
                  Use points · {db.points} available
                  <input
                    type="number"
                    min="0"
                    value={redeem}
                    onChange={(e) => use(e.target.value)}
                  />
                </label>
              )}
              <label>
                Discount %
                <input
                  type="number"
                  min="0"
                  value={discount}
                  onChange={(e) => cut(e.target.value)}
                />
              </label>
            </>
          )}
          {!trade && (
            <>
              <label>
                Coupon
                <input value={coupon} onChange={(e) => apply(e.target.value)} />
              </label>
              <label>
                Payment
                <select value={method} onChange={(e) => tender(e.target.value)}>
                  {(pos ? ["Cash", "Card", "QR", "Split"] : ["Card", "QR"]).map(
                    (v) => (
                      <option key={v}>{v}</option>
                    ),
                  )}
                </select>
              </label>
              {method === "Split" && (
                <label>
                  Cash amount
                  <input
                    type="number"
                    value={cash}
                    onChange={(e) => split(e.target.value)}
                  />
                  Card · {money(total - cash)}
                </label>
              )}
              {method !== "Cash" && (
                <label>
                  Sample reference (optional)
                  <input
                    value={ref}
                    onChange={(e) => reference(e.target.value)}
                  />
                </label>
              )}
            </>
          )}
          {web && (
            <label>
              Fulfilment
              <select value={slot} onChange={(e) => choose(e.target.value)}>
                <option value="">Standard delivery</option>
                {db.orders
                  .filter(
                    (s) =>
                      s.branch === b && s.used < s.capacity && s.date >= day(),
                  )
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      Pickup · {s.date} · {s.zone}
                    </option>
                  ))}
              </select>
            </label>
          )}
          <p>
            Subtotal {money(subtotal)} · Discount {rate}%{" "}
            {voucher && " · Voucher " + money(voucher.values[1])}{" "}
            {fee > 0 ? " · Fee " + money(fee) : ""}
          </p>
          <h2>{money(total)}</h2>
          <div className="row">
            <button
              className="gold"
              disabled={
                !lines.length ||
                (pos && !shift) ||
                (trade && !db.connections.length)
              }
              onClick={pay}
            >
              {trade
                ? "Place purchase order"
                : web
                  ? "Place demo order"
                  : "Complete demo sale"}
            </button>
            {!trade && !held && (
              <button disabled={!lines.length} onClick={hold}>
                {web ? "Reserve" : "Hold cart"}
              </button>
            )}
            {pos && !held && (
              <button
                disabled={!lines.length || !shift || !!coupon || !!+redeem}
                onClick={() => {
                  if (
                    run((d) => {
                      check(
                        permission(13, "Create", total, b),
                        "Outside sale limit",
                      );
                      queueSale(d, args, shift.register || shift.id);
                    }, "Saved on this device · stock reserved")
                  )
                    clear();
                }}
              >
                Save offline
              </button>
            )}
            <button onClick={clear}>Clear</button>
          </div>
          {pos &&
            db.offlineQueue
              ?.filter((q) => q.branch === b && !q.sale)
              .map((q) => (
                <div className="row" key={q.id}>
                  {q.id} · {money(q.total)}
                  <button
                    onClick={() => {
                      let receipt;
                      if (
                        run((d) => {
                          check(
                            permission(13, "Create", q.total, b),
                            "Outside sale limit",
                          );
                          receipt = syncSale(d, b, q.id);
                        }, "Receipt posted locally")
                      )
                        print(receipt);
                    }}
                  >
                    Sync receipt
                  </button>
                  {manager && permission(13, "Review", q.total, b) && (
                    <button
                      onClick={() => {
                        const reason = window.prompt(
                          "Reason for cancelling the unsent receipt",
                        );
                        if (reason?.trim())
                          run(
                            (d) => cancelQueued(d, b, q.id, root.user, reason),
                            "Receipt cancelled and stock released",
                          );
                      }}
                    >
                      Cancel unsent
                    </button>
                  )}
                </div>
              ))}
          {holds.map((h) => (
            <div className="cartline" key={h.id}>
              <small>
                {h.id} ·{" "}
                {h.web
                  ? "Until " + new Date(h.until).toLocaleTimeString()
                  : "On hold"}
              </small>
              <div className="row">
                <button
                  disabled={lines.length > 0}
                  onClick={() => {
                    set(h.cart);
                    pick(h.id);
                  }}
                >
                  Resume
                </button>
                <button
                  onClick={() => {
                    if (
                      run(
                        (d) =>
                          release(
                            d,
                            d.holds.find((x) => x.id === h.id),
                          ),
                        "Released",
                      ) &&
                      held === h.id
                    )
                      clear();
                  }}
                >
                  Release
                </button>
              </div>
            </div>
          ))}
        </section>
      </div>
      {!trade && (
        <section>
          <h2>{web ? "My orders" : "Sales history"}</h2>
          <Grid
            heads={["Reference", "Date", "Total", "Status", "Receipt"]}
            rows={orders.map((s) => [
              s.id,
              s.date,
              money(s.total),
              s.stage || "Recorded",
              <button
                onClick={() => {
                  print(s);
                  window.scrollTo(0, 0);
                }}
              >
                View receipt
              </button>,
            ])}
          />
        </section>
      )}
    </>
  );
}
