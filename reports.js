import { day, sum, round, money, local } from "./engine.js";
function group(rows, key, value = () => 1) {
  const map = new Map();
  for (const r of rows) {
    const k = String(key(r) ?? "Unassigned");
    map.set(k, round((map.get(k) || 0) + (+value(r) || 0)));
  }
  return [...map];
}
export function report(d, m, j, b, from, to) {
  const rows = (k) =>
    local(d.reg[k], b).filter((r) => r.date >= from && r.date <= to);
  const r = rows(m),
    v = r.map((x) => x.v);
  const sales = local(d.sales, b).filter((x) => x.date >= from && x.date <= to);
  const g = (key, val, arr = v) =>
    group(
      arr,
      (x) => x[key],
      val == null ? undefined : typeof val === "number" ? (x) => x[val] : val,
    );
  const ft = (key, filter, amount) => g(key, amount, v.filter(filter));
  const dateDiff = (date) =>
    Math.round((Date.parse(day()) - Date.parse(date)) / 86400000) || 0;
  const net = (s) => s.total - (s.refunds || 0);
  const stockDays = () =>
    rows(7).map((x) => {
      const n = sum(
        sales
          .filter(
            (s) =>
              s.stage !== "Cancelled" &&
              s.branch === x.branch &&
              Date.parse(to) - Date.parse(s.date) < 604800000,
          )
          .flatMap((s) =>
            (s.lines || []).filter((l) => l.sku === x.v[0]).map((l) => l.q),
          ),
      );
      return [x.v[0], n ? round((x.v[5] * 7) / n) : "N/A"];
    });
  const age = (x) =>
    dateDiff(x) <= 0 ? "Current" : dateDiff(x) <= 30 ? "1–30 days" : ">30 days";
  const retail = sales.filter(
    (s) => s.channel === "Retail store" && s.stage !== "Cancelled",
  );
  const holds = local(d.holds, b).filter((x) => x.web);
  const expired = rows(29).filter((x) => x.v[2] === "Cart expired");
  const sessions = retail.length + holds.length + expired.length;
  const eligible = sales.filter((s) => s.stage !== "Cancelled");
  const margin = (s) =>
    net(s) - sum((s.lines || []).map((l) => l.q * (l.cost || 0)));
  const campaigns = r.filter((x) => !x.coupon && x.start && x.end);
  const lift = campaigns.map((c) => {
    const diff = Date.parse(c.end) - Date.parse(c.start) + 86400000;
    const compare = local(d.sales, c.branch).filter(
      (s) =>
        s.stage !== "Cancelled" &&
        s.date < c.start &&
        Date.parse(s.date) >= Date.parse(c.start) - diff &&
        s.channel === (c.v[1] === "POS" ? "Point of sale" : "Retail store"),
    );
    const before = sum(compare.map(net)),
      during = sum(
        eligible
          .filter(
            (s) =>
              s.branch === c.branch &&
              s.date >= c.start &&
              s.date <= c.end &&
              s.channel ===
                (c.v[1] === "POS" ? "Point of sale" : "Retail store"),
          )
          .map(net),
      );
    return [c.v[0], before ? round((100 * (during - before)) / before) : "N/A"];
  });
  const vals = {
    1: () => [
      g(4),
      group(
        d.reg[3].filter((x) => x.v[5] === "Active"),
        () => d.reg[1][0].v[3],
      ),
      g(
        2,
        null,
        rows(29).map((x) => x.v),
      ),
    ],
    2: () => [
      group(sales, (s) => s.branch, net),
      v.map((x) => [
        x[0],
        Math.max(0, x[3] - d.devices.filter((y) => y.branch === x[0]).length),
      ]),
      ft(0, (x) => x[5] === "Closed"),
    ],
    3: () => [
      ft(0, (x) => x[5] !== "Active"),
      group(
        rows(29).filter((x) => x.v[4] === "Denied"),
        (x) => x.v[1],
      ),
      g(4),
    ],
    4: () => [
      g(4),
      ft(0, (x) =>
        v.some((y) => y[0] === x[0] && y[1] === x[1] && y[4] !== x[4]),
      ),
      g(0),
    ],
    5: () => [
      ft(2, (x) => x[5] === "Yes"),
      ft(2, (x) => x[4] === "Rejected"),
      ft(2, (x) => x[4] === "Pending"),
    ],
    6: () => [
      ft(0, (x) => !x[2]),
      group(local(d.offers, b), (x) => x.sku),
      ft(0, (x) => x[5] !== "Public"),
    ],
    7: () => [
      group(
        r,
        (x) => (dateDiff(x.date) > 30 ? "Over 30 days" : "0–30 days"),
        (x) => x.v[1],
      ),
      r.map((x) => [
        x.v[0],
        (x.variance || 0) *
          (d.reg[6].find((p) => p.v[0] === x.v[0])?.cost || 0),
      ]),
      stockDays(),
    ],
    8: () => [
      g(2, 4),
      v.map((x) => [x[0], x[3] ? round((x[4] * 100) / x[3]) : "N/A"]),
      r.filter((x) => x.v[5]).map((x) => [x.v[0], dateDiff(x.date)]),
    ],
    9: () => [
      g(0, 5),
      r.filter((x) => x.grn).map((x) => [x.v[0], dateDiff(x.date)]),
      group(
        r,
        (x) => x.v[1],
        (x) => (x.v[2] - x.v[3]) * x.cost,
      ),
    ],
    10: () => [
      rows(9).map((x) => [x.v[0], round((x.v[3] * 100) / x.v[2])]),
      ft(4, (x) => x[4] <= day(60)),
      group(
        rows(9).filter((x) => x.due < day()),
        (x) => x.v[1],
        (x) => x.v[5],
      ),
    ],
    11: () => [
      group(
        r,
        (x) => x.v[1],
        (x) =>
          x.v[4] - x.v[2] * (d.reg[6].find((p) => p.v[0] === x.sku)?.cost || 0),
      ),
      ft(1, (x) => x[5] === "Reserved", 2),
      g(1, 4),
    ],
    12: () => [
      group(
        r,
        (x) => x.date,
        (x) => x.v[2] - (x.refunds || 0) - (x.credits || 0),
      ),
      group(
        v.filter((x) => x[4] > 0),
        (x) => age(x[5]),
        (x) => x[4],
      ),
      group(
        sales.filter((s) => s.stage === "Cancelled"),
        (s) => s.date,
      ),
    ],
    13: () => [
      group(
        sales.filter((s) => s.channel === "Point of sale"),
        (s) => s.time?.slice(0, 2) + ":00",
        (s) => sum((s.lines || []).map((l) => l.q)),
      ),
      ft(0, (x) => x[4] === "Variance", 5),
      ft(2, (x) => x[4] === "Void"),
    ],
    14: () => [
      [
        [
          "Completed / tracked baskets",
          sessions ? round((100 * retail.length) / sessions) : "N/A",
        ],
      ],
      group(expired, (x) => x.date),
      group(retail, (s) =>
        !s.promised
          ? "No target"
          : s.delivered
            ? s.delivered <= s.promised
              ? "On time"
              : "Late"
            : day() > s.promised
              ? "Overdue"
              : "Open",
      ),
    ],
    15: () => [
      r
        .filter((x) => x.sku)
        .map((x) => [
          x.v[0],
          round(
            ((d.reg[6].find((p) => p.v[0] === x.sku)?.trade || 0) - x.v[3]) *
              x.v[2],
          ),
        ]),
      group(
        rows(9).filter((x) => x.trade),
        (x) => x.v[1],
        (x) => x.v[3],
      ),
      ft(1, (x) => x[5] === "Accepted"),
    ],
    16: () => [
      group(
        sales.filter(
          (s) => s.stage !== "Cancelled" && s.client && !/walk/i.test(s.client),
        ),
        (s) => s.client,
      ).filter((x) => x[1] > 1),
      v.map((x) => [x[0], eligible.some((s) => s.client === x[0]) ? 100 : 0]),
      ft(3, (x) => x[5] < day()),
    ],
    17: () => [
      [["Wallet", d.points]],
      ft(0, (x) => String(x[1]).includes("Referral")),
      group(r, (x) => x.v[0]).map(([name]) => {
        const entries = v.filter((x) => x[0] === name),
          earned = sum(entries.map((x) => x[2]));
        return [
          name,
          earned
            ? round((100 * sum(entries.map((x) => x[3]))) / earned)
            : "N/A",
        ];
      }),
    ],
    18: () => [
      g(0, (x) => x[2] - x[3]),
      group(
        r,
        (x) => x.v[0],
        (x) => x.v[2] * (d.reg[6].find((p) => p.v[0] === x.sku)?.cost || 0),
      ),
      g(1, 2),
    ],
    19: () => [
      g(1, (x) => x[2] - x[3]),
      ft(
        1,
        (x) => /Sales|Fees|Returns|Expense|Income|Cost/i.test(x[1]),
        (x) => x[3] - x[2],
      ),
      ft(
        1,
        (x) => !/Sales|Fees|Returns|Expense|Income|Cost/i.test(x[1]),
        (x) => x[2] - x[3],
      ),
      ft(
        1,
        (x) => /Cash|Bank/.test(x[1]),
        (x) => x[2] - x[3],
      ),
    ],
    20: () => [
      ft(1, (x) => x[5] !== "Matched", 4),
      g(1, 3),
      group(
        rows(26).filter((x) => x.v[4] === "Inspect"),
        (x) => x.v[0],
        (x) => dateDiff(x.date),
      ),
    ],
    21: () => [
      ft(0, (x) => x[2] === 0),
      g(0, (x) => Math.max(0, x[2] - 160) * 500),
      g(1, 5),
    ],
    22: () => [
      r.map((x) => [
        x.v[0],
        x.v[3] + x.v[4]
          ? round((100 * (x.onTime || 0)) / (x.v[3] + x.v[4]))
          : "N/A",
      ]),
      r.map((x) => [x.v[0], x.cost && x.v[3] ? round(x.cost / x.v[3]) : "N/A"]),
      g(1, 5),
    ],
    23: () => [
      r.map((x) => [
        x.v[0],
        x.km ? round((x.fuel + (x.cost || 0)) / x.km) : "N/A",
      ]),
      ft(0, (x) => x[3] <= day(30) || x[4] <= day(30)),
      r.map((x) => [
        x.v[0],
        round(
          ((x.downtime || 0) + (x.holdStart ? Date.now() - x.holdStart : 0)) /
            3600000,
        ),
      ]),
    ],
    24: () => [
      g(0, 5),
      group(
        r.filter((x) => x.sharing),
        (x) => x.v[0],
        (x) => x.v[3],
      ),
      group(r, (x) => x.expiry),
    ],
    25: () => [
      lift,
      group(
        eligible.filter((x) => x.coupon),
        (x) => x.coupon,
      ),
      group(
        eligible.filter((x) => x.campaign),
        (x) => x.campaign,
        margin,
      ),
    ],
    26: () => [
      g(2, 3).map(([sku, q]) => {
        const sold = sum(
          sales
            .filter((s) => s.stage !== "Cancelled")
            .flatMap((s) =>
              (s.lines || []).filter((l) => l.sku === sku).map((l) => l.q),
            ),
        );
        return [sku, sold ? round((q * 100) / sold) : "N/A"];
      }),
      ft(0, (x) => x[4] === "Warranty", 5),
      ft(0, (x) => x[4] === "Inspect"),
    ],
    27: () => [
      group(sales, (s) => s.date, net),
      stockDays(),
      group(
        sales.filter((s) => s.stage !== "Cancelled"),
        (s) => s.branch,
        (s) => net(s) - sum((s.lines || []).map((l) => l.q * l.cost)),
      ),
    ],
    28: () => [g(5), ft(1, (x) => x[3] < day(-7)), g(4)],
    29: () => [
      ft(1, (x) => x[4] === "Denied"),
      group(
        r.filter((x) => x.until > Date.now()),
        (x) => x.v[5],
      ),
      group(
        r.filter(
          (x) =>
            x.v[4] === "Denied" ||
            /revoke|suspend|override|rollback|permission|disable/i.test(x.v[2]),
        ),
        (x) => x.v[2],
      ),
    ],
    30: () => [
      ft(0, (x) => x[4] != x[3]),
      group(
        local(d.items, b).filter((x) => x.i === 29 && x.status === "Submitted"),
        (x) => x.branch,
      ),
      group(
        rows(29).filter((x) => x.v[2] === "Rollback"),
        (x) => x.v[3],
      ),
    ],
  };
  return vals[m]()[j];
}
