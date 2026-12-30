// Local demonstration model. No network, identity provider or production authority.
export const day = (offset = 0) =>
  new Date(Date.now() + 19800000 + offset * 86400000)
    .toISOString()
    .slice(0, 10);
export const sum = (arr) => arr.reduce((a, b) => a + Number(b), 0);
export const round = (n) => Math.round((+n + Number.EPSILON) * 100) / 100;
export const money = (n) =>
  "Rs. " + round(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const code = (i) => "M" + String(i + 1).padStart(2, "0");
export function check(v, t) {
  if (!v) throw Error(t);
}
export const uid = () => crypto.randomUUID().slice(0, 8).toUpperCase();
export const policy = (d, m, k, v) => {
  const x = d.settings[m - 1]?.[k];
  return x && x !== "Inherited" ? x : v;
};
export const number = (d, m, k, v) => {
  const x = Number(policy(d, m, k, v));
  return Number.isFinite(x) && x >= 0 ? x : v;
};
export const branches = (d) =>
  d.reg[2]
    .filter((r) => r.v[5] === "Open")
    .map((r) => r.v[0])
    .sort();
export const allowed = (d, m) => !d.hidden.includes(m);
export const active = (d, c) => d.channels.includes(c) && d.status === "Active";
export const privateAccess = (d) =>
  d.owner &&
  d.reg[1][0].v[2] === "Verified" &&
  d.reg[1][0].v[4] >= day() &&
  (!d.ownerExpiry || d.ownerExpiry >= day()) &&
  allowed(d, 15) &&
  (active(d, "B2B Buy") || active(d, "B2B Sell"));
export const local = (rows, b) =>
  rows.filter(
    (r) => b === "All branches" || r.branch === b || r.branch === "*",
  );
export function add(d, m, v, b = "*", meta = {}) {
  const r = {
    id: code(m - 1) + "-" + String(++d.seq),
    v,
    branch: b,
    date: day(),
    ...meta,
  };
  d.reg[m].unshift(r);
  return r;
}
export function log(d, actor, action, target, b = "*", outcome = "Success") {
  add(
    d,
    29,
    [new Date().toLocaleString("en-GB"), actor, action, target, outcome, uid()],
    b,
    { event: true },
  );
}
export const initialProducts = [
  ["TEA-01", "Ceylon black tea", "250 g", 925, 780, 80, "Colombo", 610],
  ["CIN-02", "Ground cinnamon", "100 g", 650, 510, 35, "Colombo", 350],
  ["PEP-03", "Black pepper", "200 g", 880, 745, 26, "Kandy", 520],
  ["TEA-04", "Green tea", "100 g", 720, 610, 47, "Kandy", 460],
  ["OIL-05", "Coconut oil", "1 L", 1200, 980, 19, "Colombo", 820],
  ["BOX-06", "Spice assortment", "6 jars", 2400, 1900, 9, "Kandy", 1300],
];
export function make(
  name = "Lanka Retail",
  key = "LR",
  sample = true,
  old = {},
) {
  const d = {
    name,
    key,
    status: "Active",
    reg: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i + 1, []])),
    seq: 1000,
    items: old.items || [],
    settings: old.settings || {},
    owner: false,
    hidden: [],
    channels: sample ? ["B2C", "D2C", "B2B Buy", "B2B Sell"] : [],
    sales: old.sales || [],
    journals: [],
    cart: {},
    holds: [],
    offers: [],
    moves: [],
    points: 0,
    shifts: {},
    rules: [],
    closed: [],
    history: [],
    templates: [],
    quotes: [],
    warnings: [],
    sector: sample ? "Retailer" : "Retailer",
    profile: {},
    connections: sample ? ["Hill Tea"] : [],
    offline: false,
    orders: [],
    customers: [],
    blocked: [],
    devices: [],
    rewards: [],
    purchases: [],
  };
  add(d, 1, [name, key, "Verified", "Growth", day(30), "Active"]);
  for (const b of sample ? ["Colombo", "Kandy"] : ["Main"]) {
    add(
      d,
      2,
      [
        b,
        b === "Kandy" ? "Nila" : "Amal",
        b === "Kandy" ? "Central" : "West",
        1,
        "08:00 – 20:00",
        "Open",
      ],
      b,
    );
    if (sample)
      d.shifts[b] = {
        id: "SHIFT-" + b,
        opening: 5000,
        date: day(),
        operator: "Amal",
        register: "01",
      };
  }
  add(d, 3, ["owner." + key, "All", "Owner", "Today", day(365), "Active"]);
  add(d, 3, [
    "admin." + key,
    "All",
    "Company admin",
    "Today",
    day(365),
    "Active",
  ]);
  add(d, 4, ["Cashier", "POS", "Discount", "Up to 5%", "Allow", 1]);
  for (const c of d.channels)
    add(d, 5, [
      name,
      d.sector,
      c.split(" ")[0],
      c.split(" ")[1] || "Sell",
      "Approved",
      "Yes",
    ]);
  if (sample) {
    initialProducts.forEach(([sku, n, u, p, t, q, b, cost], i) => {
      const qty = q - sum(d.sales.map((s) => s.qty?.[i] || 0));
      add(d, 6, [sku, n, String(200103 + i), u, p, "Public"], b, {
        trade: t,
        cost,
        category: i === 0 || i === 3 ? "Tea" : "Groceries",
        channel: "B2C",
      });
      add(
        d,
        7,
        [sku, qty + (i ? 0 : 20), i ? 0 : 5, i ? 0 : 10, i ? 0 : 5, qty],
        b,
        { batch: "LOT-" + i, expires: day(120) },
      );
      add(d, 14, [n, b, p, qty, b, "Published"], b, { sku, channel: "B2C" });
    });
    const examples = {
      8: ["TR-08", "A1", "B2", 12, 10, 2],
      9: ["PO-41", "Hill Tea", 10, 8, 8, 0],
      10: ["Hill Tea", "Tea", "30 days", "94%", day(60), "Active"],
      11: ["SO-82", "Green Shop", 10, 780, 7800, "Reserved"],
      12: ["INV-88", "Retail guest", 12000, 5000, 7000, day(7)],
      15: ["T-1042", "Hill Tea", 10, 780, day(7), "Pending"],
      16: ["S. Perera", "Retail", day(-1), "Nila", "Yes", day(3)],
      17: ["S. Perera", "Order 51", 100, 0, 40, 60],
      18: ["LOT-8", "TEA-01", 100, 94, 6, "Hold"],
      19: ["J-35", "Cash", 1000, 0, day().slice(0, 7), "POS-01"],
      20: ["RC-21", "Demo bank", 1000, 25, 975, "Matched"],
      21: ["EMP-9", day().slice(0, 7), 160, 80000, 5000, 75000],
      22: ["TRIP-5", "Kasun", 5, 4, 1, 925],
      23: ["V-42", 48200, 50000, day(25), day(50), "Available"],
      24: ["Partner A", "West", 40000, 5, 2000],
      25: ["Festive", "B2C", 250, 32, 3200, "Paused"],
      26: ["C-44", "INV-88", "TEA-01", 1, "Inspect", 0],
      27: ["Sales trend", "Owner", "Colombo", "Daily", day(), "Ready"],
      28: ["Q-4", "Sales", "Colombo", day(), "Owner", "Draft"],
      30: ["Discount ceiling", "Colombo", "5", "3", "3", 1],
    };
    for (const [m, v] of Object.entries(examples))
      add(
        d,
        +m,
        +m === 24 ? [v[0], v[1], day().slice(0, 7), ...v.slice(2)] : v,
        "Colombo",
        { sku: "TEA-01", cost: 610 },
      );
    add(
      d,
      19,
      ["J-35", "Sales", 0, 1000, day().slice(0, 7), "POS-01"],
      "Colombo",
    );
    d.points = 60;
    d.sales = d.sales.map((s) => ({
      ...s,
      date: s.date || day(),
      lines:
        s.lines ||
        Object.entries(s.qty || {})
          .filter(([, q]) => q)
          .map(([i, q]) => ({
            sku: initialProducts[i][0],
            q,
            price: initialProducts[i][3],
          })),
    }));
  }
  log(d, "System", "Workspace opened", key);
  return d;
}
export const product = (d, k, b) =>
  d.reg[6].find((x) => x.v[0] === k && (!b || x.branch === b));
export const balance = (d, k, b) =>
  d.reg[7].find((x) => x.v[0] === k && x.branch === b);
export function move(d, k, b, n, ref, hold = 0, block = 0) {
  const r = balance(d, k, b);
  check(r, "Select a product in this branch");
  const v = r.v;
  check(
    v[5] + n - hold - block >= 0 && v[3] + hold >= 0 && v[2] + block >= 0,
    "Insufficient available or reserved stock",
  );
  v[1] += n;
  v[2] += block;
  v[3] += hold;
  v[5] = Math.max(0, v[1] - v[2] - v[3] - v[4]);
  for (const offer of d.reg[14].filter((o) => o.sku === k && o.branch === b))
    offer.v[3] = v[5];
  d.moves.unshift({
    date: day(),
    branch: b,
    sku: k,
    n,
    hold,
    block,
    ref,
    remaining: v[5],
  });
}
export function journal(d, b, ref, debit, credit, amount, date = day()) {
  check(
    Number.isFinite(amount) &&
      amount <= number(d, 19, "posting limits", Number.MAX_SAFE_INTEGER),
    "Check journal posting limit",
  );
  check(!d.closed.includes(date.slice(0, 7)), "Posting period is closed");
  check(
    debit !== credit && amount > 0,
    "Use two different accounts and a positive amount",
  );
  const id = "J-" + uid();
  for (const [a, x, y] of [
    [debit, amount, 0],
    [credit, 0, amount],
  ])
    add(d, 19, [id, a, x, y, date.slice(0, 7), ref], b, { date });
  return id;
}
export function release(d, h) {
  if (h.released) return;
  h.released = true;
  if (h.web && h.until <= Date.now())
    log(d, "Store", "Cart expired", h.id, h.branch);
  if (h.web)
    for (const [k, q] of Object.entries(h.cart))
      move(d, k, h.branch, 0, "Released " + h.id, -q);
  d.holds = d.holds.filter((x) => x.id !== h.id);
}
export function pricing(
  d,
  b,
  channel,
  cart,
  discount = 0,
  coupon = "",
  redeem = 0,
  pickup = false,
) {
  const trade = channel === "Owner trade",
    web = channel === "Retail store";
  const lines = Object.entries(cart)
    .filter(([, q]) => q > 0)
    .map(([sku, q]) => {
      const p = product(d, sku, b);
      check(p, "Item not found");
      const o = d.reg[14].find(
        (x) =>
          x.sku === sku &&
          x.branch === b &&
          x.v[5] === "Published" &&
          (!x.start || x.start <= day()) &&
          (!x.end || x.end >= day()),
      );
      const scheduled = d.offers.find(
        (x) =>
          x.sku === sku &&
          x.branch === b &&
          x.start <= day() &&
          x.end >= day() &&
          x.channel === (trade ? "B2B" : web ? o?.channel : "POS"),
      );
      const price =
        scheduled?.price ??
        (trade
          ? p.tier && q >= p.tier.min
            ? p.tier.price
            : p.trade
          : web
            ? o?.v[2]
            : p.v[4]);
      return {
        sku,
        q,
        name: p.v[1],
        price: price || 0,
        cost: p.cost || 0,
        valid:
          price > 0 &&
          p.v[5] !== "Archived" &&
          (!web || (o && active(d, o.channel))) &&
          (!trade || p.trade > 0),
      };
    });
  const subtotal = round(sum(lines.map((l) => l.price * l.q)));
  const promo = d.reg[25].find(
    (x) =>
      x.coupon &&
      (!x.campaign ||
        d.reg[25].some(
          (y) => y.v[0] === x.campaign && y.branch === b && y.v[5] === "Active",
        )) &&
      x.coupon === coupon.trim().toUpperCase() &&
      x.v[5] === "Active" &&
      x.v[3] < x.cap &&
      x.min <= subtotal &&
      x.branch === b &&
      x.start <= day() &&
      x.end >= day() &&
      x.v[1] === (trade ? "B2B" : web ? "B2C" : "POS"),
  );
  const rate = promo ? promo.rate : +discount;
  const fee =
    web && !pickup
      ? d.delivery && subtotal >= d.delivery.min
        ? d.delivery.fee
        : number(d, 14, "shipping fee", 0)
      : 0;
  const voucher =
    !trade &&
    !promo &&
    (d.events || []).find(
      (e) =>
        e.title === "Create voucher" &&
        e.branch === b &&
        e.result === "Available" &&
        e.values[0] === coupon?.trim() &&
        e.values[2] >= day(),
    );
  const total = round(
    subtotal * (1 - rate / 100) +
      fee -
      redeem -
      (voucher ? voucher.values[1] : 0),
  );
  return { lines, total, rate, promo, voucher, fee, subtotal };
}
export function checkout(
  d,
  {
    channel,
    b,
    cart,
    discount,
    coupon,
    redeem = 0,
    cash,
    method,
    client,
    held,
    slot,
    ref,
    token,
  },
) {
  const pos = channel === "Point of sale",
    web = channel === "Retail store",
    trade = channel === "Owner trade";
  check(
    d.status === "Active" && branches(d).includes(b),
    "Company or outlet unavailable",
  );
  check(
    !d.reg[2].some((r) => r.v[0] === b && r.holiday === day()),
    "Outlet closed today",
  );
  check(
    !trade ||
      (privateAccess(d) && active(d, "B2B Buy") && d.connections.length),
    "Verified buyer and supplier connection required",
  );
  check(!web || active(d, "B2C") || active(d, "D2C"), "Store inactive");
  const fingerprint = JSON.stringify([
    Object.entries(cart).sort(),
    discount,
    coupon,
    redeem,
    cash,
    method,
    client,
    held,
    slot,
    ref,
  ]);
  if (token && !trade) {
    const old = d.sales.find(
      (s) => s.token === token && s.channel === channel && s.branch === b,
    );
    if (old) {
      check(
        !old.fingerprint || old.fingerprint === fingerprint,
        "Receipt payload changed",
      );
      return old;
    }
  }
  const shift = d.shifts[b];
  check(!pos || shift, "Open the register first");
  const hold = d.holds.find(
    (h) => h.id === held && h.branch === b && h.channel === channel,
  );
  check(
    !held || (hold && (!hold.web || hold.until > Date.now())),
    "Reservation expired. Review your basket.",
  );
  if (hold) release(d, hold);
  const { lines, total, rate, promo, voucher, subtotal, fee } = pricing(
    d,
    b,
    channel,
    cart,
    discount,
    coupon,
    redeem,
    !!slot,
  );
  check(
    lines.length &&
      lines.every((l) => l.valid && l.q > 0 && Number.isInteger(l.q)),
    "Check available items and quantities",
  );
  check(!coupon || promo || voucher, "Coupon expired, ineligible or exhausted");
  check(
    rate >= 0 && rate <= 100 && total >= 0 && redeem <= d.points && redeem >= 0,
    "Invalid discount or points balance",
  );
  const cap = number(d, 13, "Discount ceiling", 5);
  const override = d.reg[30].find(
    (r) => r.v[0] === "Discount ceiling" && r.v[1] === b,
  );
  check(
    promo || !pos || rate <= Math.min(cap, Number(override?.v[4] ?? cap)),
    "Discount exceeds the current branch limit",
  );
  if (trade)
    check(
      lines.every((l) => l.q >= number(d, 11, "MOQ", 10)),
      "Minimum quantity not met",
    );
  if (web && slot) {
    const s = d.orders.find((x) => x.id === slot && x.branch === b);
    check(s && s.used < s.capacity && s.date >= day(), "Slot unavailable");
    s.used++;
  }
  if (method === "Split")
    check(
      cash > 0 && cash < total,
      "Enter a cash portion between zero and the total",
    );
  check(
    !ref || !d.sales.some((x) => x.ref === ref),
    "Duplicate payment reference",
  );
  const id = "GX-" + uid(),
    date = day(),
    earned = Math.floor(
      (subtotal * (1 - rate / 100)) /
        Math.max(1, number(d, 17, "Earn ratio", 100)),
    );
  const sale = {
    id,
    branch: b,
    total,
    channel,
    date,
    method,
    lines,
    ref,
    cash: method === "Cash" ? total : method === "Split" ? +cash : 0,
    shift: pos ? shift.id : "",
    earned,
    redeem,
    client,
    rate,
    promised: web
      ? d.orders.find((s) => s.id === slot)?.date || day(3)
      : undefined,
    token,
    fingerprint,
    coupon: promo?.coupon,
    campaign: promo?.campaign,
    voucherValue: voucher?.values?.[1] || 0,
    fee,
    slot,
    stage: pos ? "Completed" : "Confirmed",
    time: new Date().toLocaleTimeString("en-GB"),
  };
  if (trade) {
    const count = sum(lines.map((x) => x.q));
    add(d, 15, [id, d.connections[0], count, total, date, "Accepted"], b);
    add(d, 9, [id, d.connections[0], count, 0, 0, 0], b, {
      trade: true,
      lines,
      cost: total / count,
    });
    log(d, "Owner", "Purchase order", id, b);
    return sale;
  }
  for (const l of lines) move(d, l.sku, b, -l.q, id);
  if (voucher) voucher.result = "Redeemed on " + id;
  if (promo) {
    promo.v[3]++;
    promo.v[4] = round(promo.v[4] + (subtotal * rate) / 100);
  }
  if (client === "S. Perera" && !trade) {
    d.points += earned - redeem;
    add(d, 17, [client, id, earned, redeem, 0, d.points], b);
  } else {
    check(!redeem, "Choose a member first");
    sale.earned = 0;
  }
  d.sales.unshift(sale);
  add(d, 12, [id, client, total, total, 0, date], b, {
    qty: sum(lines.map((x) => x.q)),
    channel,
    lines,
  });
  if (pos)
    add(
      d,
      13,
      [
        id,
        sale.time,
        shift.operator,
        sum(lines.map((x) => x.q)),
        method,
        total,
      ],
      b,
    );
  add(d, 20, [id, method, total, 0, total, "Pending"], b);
  if (sale.cash) journal(d, b, id, "Cash", "Sales", sale.cash);
  if (total - sale.cash > 0)
    journal(d, b, id, "Bank", "Sales", round(total - sale.cash));
  const cost = sum(lines.map((l) => l.cost * l.q));
  if (cost) journal(d, b, id, "Cost of sales", "Inventory", cost);
  log(d, client, channel, id, b);
  return sale;
}
export function receive(d, r, n) {
  check(
    r &&
      (!r.seller || r.shipping === "Dispatched") &&
      (!r.lines || n === r.v[2]) &&
      n > 0 &&
      n <= r.v[2] - r.v[3],
    "Check outstanding quantity",
  );
  const id = "GRN-" + uid();
  for (const l of r.lines || [
    { sku: r.sku, q: n * (r.pack || 1), price: r.cost },
  ])
    move(d, l.sku, r.branch, l.q, id);
  r.v[3] += n;
  r.grn = id;
  d.purchases.unshift({
    id,
    po: r.v[0],
    n,
    units: n * (r.pack || 1),
    branch: r.branch,
    date: day(),
  });
  if (r.cost) {
    const value = round(n * r.cost);
    journal(d, r.branch, id, "Inventory", "GRNI", value);
    r.accrued = round((r.accrued || 0) + value);
  }
}
export function payment(d, r, amount, ref, method) {
  check(
    r && amount > 0 && amount <= r.v[4],
    "Amount must be within the outstanding invoice balance",
  );
  check(
    ref.trim() &&
      !d.reg[20].some(
        (x) => String(x.v[0]).trim().toUpperCase() === ref.trim().toUpperCase(),
      ),
    "Payment reference already used",
  );
  r.v[3] = round(r.v[3] + amount);
  r.v[4] = round(r.v[4] - amount);
  add(d, 20, [ref, method, amount, 0, amount, "Pending"], r.branch, {
    invoice: r.v[0],
  });
  journal(
    d,
    r.branch,
    ref,
    method === "Cash" ? "Cash" : "Bank",
    "Receivables",
    amount,
  );
}
export function post(d, x) {
  const m = x.i + 1,
    b = x.branch,
    second = x.form === 1,
    ref = x.id;
  const [a, c, f, g, h] = Object.entries(x.data)
    .filter(([key]) => !key.startsWith("Extra "))
    .map(([, val]) => val);
  const rows = (n) => local(d.reg[n], b),
    find = (n, k) => {
      const r = rows(n).find((y) => y.v[0] === k || y.id === k);
      check(r, "Missing linked " + code(n - 1) + " reference: " + k);
      return r;
    };
  const put = (v, meta, branch = b) => add(d, m, v, branch, { ...meta, ref });
  const unique = (idx, value) =>
    check(
      !d.reg[m].some(
        (r) => String(r.v[idx]).toLowerCase() === value.toLowerCase(),
      ),
      "This reference is already in use",
    );
  const sku = (k) => {
    const p = product(d, k, b);
    check(p, "Product unavailable in this branch");
    return p;
  };
  if (second)
    switch (m) {
      case 1:
        d.reg[1][0].v[3] = a;
        check(c >= day(), "Use today or a future date");
        extend(
          d,
          day(
            Math.max(
              0,
              Math.round((Date.parse(c) - Date.parse(day())) / 86400000),
            ) + (/year|annual/i.test(g) ? 365 : 30),
          ),
        );
        d.profile.cycle = g;
        break;
      case 2: {
        const r = find(2, a);
        check(!d.devices.some((x) => x.device === c), "Till already paired");
        check(
          !d.limits || d.devices.length < d.limits.terminals,
          "POS terminal limit reached",
        );
        d.devices.push({ device: c, branch: a, register: f, group: g });
        r.v[3]++;
        break;
      }
      case 3: {
        const r = find(3, a);
        check(
          !["Owner", "Company admin"].includes(r.v[2]),
          "Use administrator recovery to change this account",
        );
        r.v[5] = "Revoked";
        r.v[4] = c;
        break;
      }
      case 4:
        check(
          !/owner|tenant isolation|audit integrity/i.test(a),
          "Protected rule",
        );
        put(["Conditional", a, c, f, g, d.seq], { until: h }, "*");
        break;
      case 5: {
        const channel = a === "B2B" ? a + " " + c : a;
        check(
          !channel.startsWith("G2") || d.sector === "Government agency",
          "Agency evidence required",
        );
        if (!d.channels.includes(channel)) d.channels.push(channel);
        put([d.name, d.sector, a, c, "Approved", "Yes"], {}, "*");
        break;
      }
      case 6: {
        const p = sku(a);
        check(
          c !== "B2B" || active(d, "B2B Sell"),
          "Wholesale selling is disabled",
        );
        check(+f > 0, "Price must be positive");
        d.offers.unshift({
          sku: a,
          branch: b,
          channel: c,
          price: +f,
          start: g,
          end: h,
        });

        break;
      }
      case 7:
        move(d, a, b, (f === "Remove" ? -1 : 1) * Number(c), ref);
        break;
      case 8: {
        const r = find(8, a);
        check(
          !r.site && +c > 0 && +c <= r.v[5] && +f >= 0 && +f <= +c,
          "Over-receipt or invalid damage count",
        );
        r.v[4] += +c;
        r.v[5] -= +c;
        move(d, r.sku, b, +c, ref, 0, +f);
        break;
      }
      case 9: {
        const r = find(9, a);
        check(r.grn === c, "GRN must match this PO");
        const expected = r.accrued ?? round((r.v[3] - r.v[4]) * r.cost);
        check(
          expected > 0 && +g > 0 && f.trim(),
          "No unbilled receipt or invalid invoice",
        );
        check(
          !d.reg[9].some((y) =>
            [y.bill, ...(y.bills || []).map((t) => t.id)].some(
              (k) => k?.trim().toUpperCase() === f.trim().toUpperCase(),
            ),
          ),
          "Duplicate invoice",
        );
        r.v[5] = round(+g - expected);
        r.bill = f;
        (r.bills ??= []).push({
          id: f,
          grn: c,
          date: day(),
          expected,
          amount: +g,
          variance: r.v[5],
        });
        if (!r.v[5]) {
          if (r.accrued) journal(d, b, f, "GRNI", "Payables", expected);
          r.dueBalance = round((r.dueBalance || 0) + expected);
          r.accrued = 0;
          r.v[4] = r.v[3];
        }
        break;
      }
      case 10: {
        const r = find(10, a);
        check(c.includes("*") || c.includes("•"), "Use a masked demo account");
        r.bank = c;
        break;
      }
      case 11: {
        const r = find(11, a);
        check(
          !r.buyer && r.v[5] === "Reserved",
          "Select an open internal reservation",
        );
        check(+c <= +f, "Exposure exceeds credit limit");
        r.v[5] = "Released";
        break;
      }
      case 12:
        payment(d, find(12, a), +f, c, "Bank");
        break;
      case 13: {
        const s = d.shifts[b];
        check(
          !d.offlineQueue?.some((x) => x.branch === b && !x.sale),
          "Sync offline receipts first",
        );
        check(s && a === s.id, "Select current shift");
        const sales = d.sales.filter(
          (r) => r.shift === a && r.stage !== "Cancelled",
        );
        const diff = round(+c - s.opening - sum(sales.map((r) => r.cash || 0)));
        put([a, day(), s.operator, sales.length, "Variance", diff], {
          counted: +c,
          card: +f,
        });
        delete d.shifts[b];
        break;
      }
      case 14:
        check(+f > 0 && branches(d).includes(g), "Invalid pickup outlet");
        d.orders.push({
          id: ref,
          branch: g,
          date: c,
          capacity: +f,
          used: 0,
          zone: a,
        });
        break;
      case 15: {
        const r = find(15, a);
        check(
          privateAccess(d) && r.v[5] === "Pending",
          "An active open quote is required",
        );
        r.v[3] = +c;
        r.v[4] = f;
        r.v[5] = "Offered";
        r.terms = g;
        break;
      }
      case 16: {
        const r = find(16, a);
        check(r.v[4] === "Yes" || g === "Service", "Contact opted out");
        r.v[3] = c;
        r.v[5] = f;
        break;
      }
      case 17:
        check(
          d.sales.some((s) => s.id === c && s.client === a),
          "Use a settled customer order",
        );
        check(!d.reg[17].some((y) => y.adjust === c), "Already adjusted");
        d.points += +f;
        put([a, c, +f, 0, 0, d.points], { adjust: c });
        break;
      case 18: {
        const r = find(18, a);
        check(
          r.bom && Math.abs(+c - f - g) < 0.001,
          "Input must equal good output plus waste",
        );
        unique(0, h);
        move(d, r.component, b, -Number(c), ref);
        put([h, r.v[1], +c, +f, +g, "Hold"], { sku: r.v[1] });
        break;
      }
      case 19: {
        const j = rows(19).filter((y) => y.v[0] === a);
        check(j.length === 2 && !j[0].reversed, "Select an unreversed journal");
        journal(
          d,
          b,
          "Reversal " + a,
          j.find((y) => y.v[3]).v[1],
          j.find((y) => y.v[2]).v[1],
          j[0].v[2] + j[0].v[3],
          c,
        );
        j.forEach((y) => (y.reversed = true));
        break;
      }
      case 20: {
        const r = find(20, c);
        check(
          !r.allocated &&
            a.trim() &&
            !rows(20).some(
              (y) =>
                y.bankLine?.trim().toUpperCase() === a.trim().toUpperCase(),
            ) &&
            !d.statements?.some(
              (s) =>
                s.branch === b &&
                s.lines.some((l) => l.id === a.trim().toUpperCase()),
            ) &&
            +f >= 0 &&
            r.v[5] === "Pending" &&
            +f <= r.v[2],
          "Already matched or fee too high",
        );
        r.v[3] = +f;
        r.v[4] = round(r.v[2] - f);
        r.v[5] = "Matched";
        r.bankLine = a;
        if (+f) journal(d, b, ref, "Fees", "Bank", +f);
        break;
      }
      case 21: {
        check(
          !rows(21).some(
            (y) =>
              y.v[1] === a &&
              y.v[0].trim().toLowerCase() === c.trim().toLowerCase(),
          ),
          "Payroll already processed",
        );
        check(+f > 0 && +h >= 0, "Check hours and deductions");
        const gross = round(+f * (d.payRate ?? 500) + Number(g));
        check(gross >= +h, "Deduction exceeds pay");
        put([c, a, +f, gross, +h, gross - h]);
        break;
      }
      case 22: {
        const r = find(22, a);
        const vehicle = find(23, r.vehicle);
        check(
          vehicle.v[5] === "Available" &&
            vehicle.v[3] >= day() &&
            vehicle.v[4] >= day(),
          "Assign an available vehicle with current documents",
        );
        check(r.v[3] + r.v[4] < r.v[2], "No pending stops");
        if (c === "Delivered" && day() <= r.due) r.onTime = (r.onTime || 0) + 1;
        r.v[c === "Delivered" ? 3 : 4]++;
        r.v[5] += +g;
        break;
      }
      case 23: {
        const r = find(23, a);
        check(+f >= r.v[1], "Meter must not decrease");
        r.v[2] = +f;
        r.service = c;
        r.workshop = g;
        r.cost = +h;
        r.holdStart ??= Date.now();
        r.v[5] = "Workshop";
        break;
      }
      case 24: {
        const r = find(24, a);
        check(
          +f >= +g && r.expiry >= day(),
          "Check agreement validity or returns",
        );
        check(
          !rows(24).some((y) => y.v[0] === a && y.v[2] === c),
          "Statement already posted",
        );
        put([a, r.v[1], c, +f - g, r.v[4], round(((+f - g) * r.v[4]) / 100)], {
          expiry: r.expiry,
        });
        break;
      }
      case 25: {
        const r = rows(25).find((y) => !y.coupon && y.v[5] === "Active");
        check(r, "Activate a campaign first");
        unique(0, a.toUpperCase());
        put([a.toUpperCase(), r.v[1], 0, 0, 0, "Active"], {
          campaign: r.v[0],
          coupon: a.toUpperCase(),
          min: +c,
          cap: +f,
          rate: r.rate,
          start: r.start,
          end: r.end,
          segment: g,
        });
        break;
      }
      case 26: {
        const r = find(26, a),
          inv = find(12, r.v[1]);
        const credit = f === "Credit & restock";
        check(
          +g <= number(d, 26, "refund cap", Number.MAX_SAFE_INTEGER),
          "Refund exceeds company cap",
        );
        check(
          r.v[4] === "Inspect" &&
            +g >= 0 &&
            (credit
              ? +g > 0 && +g <= inv.v[4]
              : +g <= round(inv.v[3] - (inv.refunds || 0))),
          "Refund exceeds available paid amount or already processed",
        );
        const line = inv.lines?.find((y) => y.sku === r.v[2]);
        if (line) {
          const sale = d.sales.find((y) => y.id === r.v[1]);
          check(!sale || sale.stage !== "Cancelled", "Receipt already voided");
          check(
            +g <= round(line.price * r.v[3] * (1 - (sale?.rate || 0) / 100)),
            "Above net line value",
          );
        }
        if (credit) {
          inv.credits = round((inv.credits || 0) + Number(g));
          inv.v[4] = round(inv.v[4] - g);
        } else inv.refunds = round((inv.refunds || 0) + Number(g));
        r.v[5] = +g;
        r.v[4] = f;
        if (credit || f === "Restock" || f === "Quarantine") {
          check(
            f === "Quarantine" || c === "Good",
            "Damaged stock must be quarantined",
          );
          if (line?.cost)
            journal(
              d,
              b,
              ref,
              "Inventory",
              "Cost of sales",
              round(line.cost * r.v[3]),
            );
          move(d, r.v[2], b, r.v[3], ref, 0, f === "Quarantine" ? r.v[3] : 0);
        }
        if (+g) {
          journal(
            d,
            b,
            "CN-" + ref,
            "Returns",
            credit ? "Receivables" : "Bank",
            +g,
          );
          r.credit = "CN-" + ref;
          if (credit) break;
          add(
            d,
            20,
            ["RF-" + ref, "Refund", -Number(g), 0, -Number(g), "Matched"],
            b,
            { invoice: r.v[1], credit: r.credit },
          );
          const sale = d.sales.find((y) => y.id === r.v[1]);
          if (sale) {
            sale.refunds = inv.refunds;
            const n =
              Math.floor((sale.earned * inv.refunds) / sale.total) -
              (sale.reversed || 0);
            if (n > 0) {
              sale.reversed = (sale.reversed || 0) + n;
              d.points -= n;
              add(d, 17, [sale.client, sale.id, 0, 0, n, d.points], b);
            }
          }
        }
        break;
      }
      case 27:
        put([a, c, b, f, day(), "Scheduled"], { format: g });
        break;
      case 28:
        find(28, a).v[5] = c;
        break;
      case 29:
        check(
          a === d.key && +f <= number(d, 29, "access duration", 30),
          "Check tenant and duration",
        );
        put([day(), "Support", c, g, "Temporary", ref], {
          until: Date.now() + 60000 * f,
        });
        break;
      case 30: {
        const item = d.history.find((y) => y.id === a);
        check(item && item.old, "No earlier revision available");
        d.settings[item.i] = item.old;
        put([a, c, "Prior version", "Restored", "Restored", d.seq]);
        break;
      }
    }
  else
    switch (m) {
      case 1:
        check(
          c.toUpperCase() === d.key,
          "Use Companies to register another tenant",
        );
        d.name = a;
        d.reg[1][0].v[0] = a;
        d.profile = { ...d.profile, registration: f, country: g, contact: h };
        break;
      case 2:
        check(
          !d.limits || d.reg[2].length < d.limits.branches,
          "Branch limit reached",
        );
        unique(0, a);
        put([a, g, f, 0, "08:00 – 20:00", "Open"], { address: c }, a);
        break;
      case 3:
        check(
          c.toUpperCase() === d.key &&
            branches(d).includes(h) &&
            !a.includes("@") &&
            !/owner/i.test(g),
          "Check company code, role and branch",
        );
        if (g === "Franchise")
          check(
            rows(24).some(
              (x) => x.v[0] === f && x.branch === h && x.expiry >= day(),
            ),
            "Use an active partner name as the employee reference",
          );
        check(
          !d.limits || d.reg[3].length < d.limits.seats,
          "Employee limit reached",
        );
        unique(0, a + "." + d.key);
        put(
          [a + "." + d.key, h, g, "—", day(30), "Active"],
          { employee: f },
          h,
        );
        break;
      case 4:
        check(!/owner|platform/i.test(a), "Use ownership verification");
        put([a, c, f, g, "Allow", 1], { mask: h }, "*");
        break;
      case 5:
        d.sector = a;
        d.profile.industry = f;
        put([d.name, a, g, "Requested", "Pending", "No"], {}, "*");
        break;
      case 6:
        unique(0, a);
        unique(2, h);
        put([a, c, h, g, 0, "Draft"], { category: f, cost: 0, trade: 0 });
        add(d, 7, [a, 0, 0, 0, 0, 0], b, { batch: "NEW" });
        break;
      case 7: {
        const r = find(7, a);
        r.count = +g;
        r.variance = +g - r.v[1];
        r.batch = f;
        break;
      }
      case 8:
        check(a !== c && +h > 0, "Choose different bins and positive quantity");
        move(d, f, b, -Number(h), ref);
        put([ref, a, c, +h, 0, +h], { sku: f });
        break;
      case 9:
        check(
          rows(10).some((y) => y.v[0] === a && y.v[5] === "Active"),
          "Select an active local supplier",
        );
        sku(c);
        check(
          +f > 0 && +g > 0 && +f * g <= number(d, 9, "Spend thresholds", 1e9),
          "Check cost, quantity and approval limit",
        );
        put([ref, a, +f, 0, 0, 0], {
          sku: c,
          pack: sku(c).pack || 1,
          cost: +g,
          due: h,
        });
        break;
      case 10:
        unique(0, a);
        check(
          !d.reg[10].some((y) => y.registration === c),
          "Duplicate registration",
        );
        put([a, f, h, "—", day(365), "Active"], {
          registration: c,
          contact: g,
        });
        break;
      case 11: {
        check(active(d, "B2B Sell"), "Wholesale selling is disabled");
        const r = sku(f);
        check(
          g >= number(d, 11, "MOQ", 10) &&
            g % number(d, 11, "pack size", 1) === 0 &&
            r.trade > 0,
          "Check MOQ, price and pack multiple",
        );
        move(d, f, b, 0, ref, +g);
        put([ref, a, +g, r.trade, round(+g * r.trade), "Reserved"], { sku: f });
        break;
      }
      case 12: {
        const n = round(+f * g);
        check(+f > 0 && n > 0, "Invalid price or quantity");
        move(d, c, b, -Number(f), ref);
        put([ref, a, n, 0, n, day(number(d, 12, "payment terms", 14))], {
          lines: [{ sku: c, q: +f, price: +g, cost: sku(c).cost }],
        });
        journal(d, b, ref, "Receivables", "Sales", n);
        if (sku(c).cost)
          journal(
            d,
            b,
            ref,
            "Cost of sales",
            "Inventory",
            round(sku(c).cost * f),
          );
        break;
      }
      case 13:
        check(
          !d.limits || Object.keys(d.shifts).length < d.limits.terminals,
          "Terminal limit reached",
        );
        check(!d.shifts[b], "Close current shift first");
        d.shifts[b] = {
          id: ref,
          opening: +f,
          date: g,
          operator: c,
          register: a,
        };
        break;
      case 14: {
        const r = sku(a);
        check(
          ["B2C", "D2C"].includes(c) && active(d, c) && +g > 0,
          "Retail channel and price required",
        );
        d.reg[14] = d.reg[14].filter((o) => o.sku !== a || o.branch !== b);
        put([r.v[1], b, +g, balance(d, a, b).v[5], f, "Published"], {
          sku: a,
          channel: c,
          start: h,
        });
        r.v[5] = "Public";
        break;
      }
      case 15:
        check(
          privateAccess(d) &&
            d.connections.includes(a) &&
            +f >= number(d, 11, "MOQ", 10),
          "Verify supplier and MOQ",
        );
        unique(0, h);
        put([h, a, +f, 0, g, "Pending"], { sku: c });
        break;
      case 16:
        unique(0, a);
        put([a, "Retail", "—", "Unassigned", h, "—"], { zone: f, language: g });
        break;
      case 17:
        check(+c > 0 && +f > 0, "Positive spend and points required");
        d.settings[16] = { ...d.settings[16], "Earn ratio": +c / f };
        put([a, "Rule", +f, 0, 0, 0]);
        break;
      case 18:
        sku(a);
        sku(f);
        check(a !== f, "Component must differ from output");
        put([ref, a, +g, 0, 0, "BOM"], { component: f, bom: true, version: c });
        break;
      case 19:
        check(
          !rows(19).some((y) => y.v[5] === a),
          "Duplicate journal reference",
        );
        journal(d, b, a, c, f, +g, h);
        break;
      case 20:
        payment(d, find(12, a), +f, c, g);
        break;
      case 21:
        unique(0, a);
        put([a, "Roster", 0, 0, 0, 0], { name: c, grade: h }, f);
        break;
      case 22: {
        const r = find(23, c);
        check(
          r.v[5] === "Available" && r.v[3] >= g && r.v[4] >= g && +h <= 1000,
          "Vehicle on hold, expired documents or load exceeds 1000",
        );
        unique(0, a);
        put([a, f, 1, 0, 0, 0], { vehicle: c, due: g });
        break;
      }
      case 23:
        unique(0, a);
        put([a, +g, +g + 5000, day(365), h, "Available"], { category: c }, f);
        break;
      case 24:
        unique(0, a);
        put([a, c, "Agreement", 0, +h, 0], { expiry: g });
        break;
      case 25:
        unique(0, a);
        put(
          [
            a,
            c,
            rows(16).filter((r) => r.v[4] === "Yes").length,
            0,
            0,
            "Active",
          ],
          { rate: +f, start: g, end: h },
        );
        break;
      case 26: {
        const inv = find(12, a),
          line = inv.lines?.find((l) => l.sku === c),
          claimed = sum(
            rows(26)
              .filter((y) => y.v[1] === a && y.v[2] === c)
              .map((y) => y.v[3]),
          );
        check(
          !d.sales.some((s) => s.id === a && s.stage === "Cancelled") &&
            line &&
            +f > 0 &&
            +f + claimed <= line.q,
          "Check invoice line and remaining quantity",
        );
        check(
          inv.date >= day(-number(d, 26, "Return window", 36500)),
          "Return window closed",
        );
        put([ref, a, c, +f, "Inspect", 0]);
        break;
      }
      case 27:
        put([a, "Owner", h, g, day(), "Ready"], { dimension: c, chart: f }, h);
        break;
      case 28:
        check(
          !/other tenant|payroll|salary|wholesale|private|b2b/i.test(a),
          "Outside permitted datasets",
        );
        put([ref, g, b, day(), "Owner", "Draft"], { question: a });
        break;
      case 29:
        put([day(), g, "Incident " + c, a, "Open", ref]);
        break;
      case 30: {
        const parent = number(d, 13, "Discount ceiling", 5);
        check(
          a === "Discount ceiling" &&
            +f >= 0 &&
            +f <= parent &&
            branches(d).includes(c),
          "Use Discount ceiling and a value within the company limit",
        );
        put([a, c, parent, +f, +f, d.seq], {}, c);
        break;
      }
    }
}

export function canOverride(d, x) {
  const [key, branch, limit] = Object.values(x.data);
  return (
    key === "Discount ceiling" &&
    +limit >= 0 &&
    +limit <= number(d, 13, "Discount ceiling", 5) &&
    branches(d).includes(branch)
  );
}
export function decideOverride(d, x, role) {
  const ok = canOverride(d, x);
  if (ok) post(d, x);
  x.status = ok ? "Approved" : "Returned";
  x.reason = ok ? "" : "Outside company discount ceiling or closed outlet";
  x.decided = role;
  log(
    d,
    role,
    "Override " + x.status,
    x.id,
    x.branch,
    ok ? "Success" : "Denied",
  );
  return ok;
}
export function checkGrant(d, id) {
  const row = d.reg[29].find((x) => x.id === id && x.until);
  const pass = !!row && row.v[4] === "Temporary" && Date.now() < row.until;
  log(
    d,
    "Support",
    "Grant check",
    id,
    row?.branch || "*",
    pass ? "Success" : "Denied",
  );
  return pass ? "Grant active" : "Access denied";
}
export function partnerRows(d, actor) {
  if (
    actor?.v[2] !== "Franchise" ||
    actor.v[5] !== "Active" ||
    actor.v[4] < day() ||
    !allowed(d, 24)
  )
    return [];
  return d.reg[24]
    .filter(
      (x) =>
        x.branch === actor.v[1] &&
        x.v[0] === actor.employee &&
        x.expiry >= day(),
    )
    .map((x) => [x.v[0], x.v[2], x.v[3], x.v[5], x.id]);
}

export function extend(d, end) {
  const company = d.reg[1][0].v,
    previous = company[4];
  if (end <= previous) return;
  for (const m of d.reg[3]) {
    if (
      ["Owner", "Company admin"].includes(m.v[2]) &&
      m.v[4] === previous &&
      m.followSubscription !== false
    )
      m.v[4] = end;
  }
  company[4] = end;
}
