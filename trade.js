// Local simulation. Only publish SKU, seller-facing prices and availability.
import {
  make,
  day,
  check,
  product,
  balance,
  active,
  branches,
  add,
  move,
  checkout,
  number,
  log,
  privateAccess,
  sum,
  round,
  allowed,
} from "./engine.js";
export function sampleSupplier() {
  const d = make("Hill Tea", "HILL", true);
  d.sector = "Wholesaler";
  d.channels = ["B2B Sell"];
  d.connections = [];
  for (const n of [
    5, 8, 9, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27,
    28, 29, 30,
  ])
    d.reg[n] = [];
  for (const row of d.reg[7]) {
    row.v[1] = row.v[5] = 300;
    row.v[2] = row.v[3] = row.v[4] = 0;
  }
  d.points = 0;
  add(d, 5, [d.name, d.sector, "B2B", "Sell", "Approved", "Yes"]);
  return d;
}
export function suppliers(root, d) {
  if (!privateAccess(d) || !active(d, "B2B Buy")) return [];
  return root.tenants.filter(
    (s) =>
      s !== d &&
      d.connections.includes(s.name) &&
      s.reg[1][0].v[2] === "Verified" &&
      s.reg[1][0].v[4] >= day() &&
      active(s, "B2B Sell") &&
      allowed(s, 11) &&
      allowed(s, 15) &&
      (!s.ownerExpiry || s.ownerExpiry >= day()) &&
      !d.reg[10].some((x) => x.v[0] === s.name && x.v[5] !== "Active"),
  );
}
export function offerView(d, s, b) {
  const branch = branches(s).includes(b) ? b : branches(s)[0];
  const view = {
    ...d,
    reg: { ...d.reg, 6: [], 7: [] },
    offers: s.offers
      .filter((o) => o.branch === branch && o.channel === "B2B")
      .map((o) => ({ ...o, branch: b })),
    connections: [s.name],
    regBranch: branch,
  };
  for (const r of s.reg[6].filter(
    (r) => r.branch === branch && r.trade > 0 && r.v[5] !== "Archived",
  )) {
    const k = r.v[0],
      p = product(d, k, b),
      stock = balance(s, k, branch);
    if (!stock || (p && p.v[5] === "Archived")) continue;
    view.reg[6].push({
      v: [...r.v],
      trade: r.trade,
      category: r.category,
      branch: b,
      tier:
        r.tier && [d.name, d.sector, d.key, "All"].includes(r.tier.name)
          ? r.tier
          : null,
    });
    view.reg[7].push({ v: [k, 0, 0, 0, 0, stock.v[5]], branch: b });
  }
  return view;
}
export function placeTrade(root, d, key, args, token) {
  const s = suppliers(root, d).find((s) => s.key === key);
  check(
    s && token && args.channel === "Owner trade",
    "Select an active, connected wholesale supplier",
  );
  const prior = d.reg[9].find((x) => x.token === token);
  if (prior) return prior.receipt;
  const view = offerView(d, s, args.b),
    b = view.regBranch;
  const sale = checkout(view, { ...args, coupon: "", discount: 0, redeem: 0 });
  const po = d.reg[9][0];
  const count = sum(sale.lines.map((l) => l.q));
  for (const l of sale.lines) {
    check(
      l.q >= number(s, 11, "MOQ", 10) &&
        l.q % number(s, 11, "pack size", 1) === 0,
      "Check seller minimum quantity and pack multiple",
    );
    move(s, l.sku, b, 0, sale.id, l.q);
    const r = product(view, l.sku, args.b);
    if (!product(d, l.sku, args.b)) {
      add(d, 6, [l.sku, l.name, r.v[2], r.v[3], 0, "Private"], args.b, {
        trade: 0,
        cost: l.price,
        category: r.category,
      });
      add(d, 7, [l.sku, 0, 0, 0, 0, 0], args.b);
    }
    delete l.cost;
  }
  sale.supplier = s.name;
  Object.assign(po, {
    seller: key,
    token,
    receipt: sale,
    shipping: "Reserved",
  });
  add(
    s,
    11,
    [sale.id, d.name, count, round(sale.total / count), sale.total, "Reserved"],
    b,
    {
      buyer: d.key,
      lines: sale.lines.map(({ sku, q, price }) => ({ sku, q, price })),
    },
  );
  log(s, "Owner", "Trade received", sale.id, b);
  return sale;
}
export function syncTrade(root, d) {
  for (const order of d.reg[11].filter((x) => x.buyer)) {
    const buyer = root.tenants.find((t) => t.key === order.buyer);
    const po = buyer?.reg[9].find(
      (x) => x.seller === d.key && x.v[0] === order.v[0],
    );
    if (!po || po.shipping === order.v[5]) continue;
    po.shipping = order.v[5];
    const trade = buyer.reg[15].find((x) => x.v[0] === po.v[0]);
    if (trade) trade.v[5] = po.shipping;
    log(buyer, "Supplier", po.shipping, po.v[0], po.branch);
  }
}
