import {
  add,
  balance,
  branches,
  check,
  day,
  journal,
  move,
  product,
  round,
  post,
} from "../engine.js";
import {
  key,
  cash,
  paySupplier,
  importStatement,
  matchLine,
} from "../controls.js";

// Every command is simulated on submission and revalidated against live balances at approval.
export const commands = {
  "Supplier payment": [[9, 20, 19], "po:payable reference amount:number"],
  "Bank statement": [
    [20],
    "reference opening:signed closing:signed movements:csv",
  ],
  "Allocate bank line": [[20], "statement line payment amount:number"],
  "Route load": [
    [22, 7, 12],
    "reference vehicle:vehicle customer sku:sku quantity:units price:number",
  ],
  "Route delivery": [[22, 7, 12, 19], "route:route reference quantity:units"],
  "Route collection": [
    [22, 12, 20, 19],
    "route:route invoice:invoice reference amount:number",
  ],
  "Route deposit": [[22, 19, 20], "route:route reference amount:number"],
  "Route unload": [[22, 7], "route:route quantity:units"],
  "Close route": [[22], "route:route"],
  "Transfer loss": [[8, 7, 19], "transfer:transfer quantity:units reason"],
  "Site dispatch": [
    [8, 7, 6],
    "reference destination:outlet sku:sku quantity:units",
  ],
  "Site receipt": [[8, 7, 6], "shipment:shipment quantity:units damaged:whole"],
  "Production batch": [
    [18, 6, 7, 19],
    "reference component:sku output:sku planned:units per_unit:units good:units scrap:whole unit_cost:number conversion:number finished_value:number",
  ],
  "Certify milestone": [
    [26, 12, 19],
    "reference contract customer certificate amount:number retention:number release_condition",
  ],
  "Release retention": [
    [26, 12, 19],
    "milestone:milestone evidence amount:number",
  ],
  "Pay rate": [[21], "hourly_rate:number"],
  "Hire employee": [
    [21, 3],
    "reference employee member:member start:date contract roster",
  ],
  "Approved time": [
    [21],
    "employee_id:employee period:month hours:number allowance:number deductions:number",
  ],
  "Payroll run": [[21, 19], "timesheet:timesheet"],
  "Pay employee": [[21, 19, 20], "payslip:slip reference"],
  "Employee exit": [[21, 3], "employee_id:employee exit_date:date clearance"],
  "Budget approval": [[19], "reference project ceiling:number"],
  "Expense settlement": [
    [19, 20],
    "budget:budget reference receipt category amount:number",
  ],
  "Tax estimate": [[19], "reference taxable:number rate:number effective:date"],
  "Asset acquisition": [
    [23, 19],
    "reference asset cost:number residual:number months:units",
  ],
  Depreciation: [[23, 19], "asset_id:asset period:month"],
};
export const forms = Object.entries(commands).map(
  ([name, [modules, text]]) => ({
    name,
    modules,
    keys: [],
    fields: text.split(" ").map((t) => {
      const [k, kind = "text"] = t.split(":");
      return [k, kind, 1, ""];
    }),
  }),
);
export const list = (d, b, type) =>
  (d.activity || []).filter((x) => x.branch === b && x.type === type);
export function requirements(d, b, v) {
  const units = v.planned * v.per_unit;
  return {
    units,
    shortage: Math.max(0, units - (balance(d, v.component, b)?.v[5] || 0)),
    value: round(units * v.unit_cost + Number(v.conversion)),
  };
}
export function execute(d, b, name, v, user) {
  const { reference: id, quantity: q, amount: n, sku: k } = v;
  const get = (type, ref) => {
    const x = list(d, b, type).find((a) => a.id === ref);
    check(x && !x.closed, "Select an open " + type);
    return x;
  };
  function record(type, props = {}, ref = id) {
    check(
      ref && !list(d, b, type).some((x) => key(x.id) === key(ref)),
      "Duplicate " + type,
    );
    (d.activity ??= []).unshift({
      ...v,
      ...props,
      type,
      branch: b,
      id: ref,
      date: day(),
    });
  }
  function bank(value, method) {
    check(
      !d.reg[20].some((x) => key(x.v[0]) === key(id)),
      "Duplicate bank reference",
    );
    add(d, 20, [id, method, value, 0, value, "Pending"], b);
  }
  const entry = (debit, credit, value, ref = id) => {
    if (value) journal(d, b, ref, debit, credit, cash(value));
  };
  switch (name) {
    case "Supplier payment":
      return paySupplier(d, b, v.po, id, n);
    case "Bank statement":
      return importStatement(d, b, id, v.opening, v.closing, v.movements);
    case "Allocate bank line":
      return matchLine(d, b, v.statement, v.line, v.payment, n);
    case "Route load": {
      check(
        v.price > 0 &&
          d.reg[23].some(
            (r) =>
              r.branch === b &&
              r.v[0] === v.vehicle &&
              r.v[5] === "Available" &&
              r.v[3] >= day() &&
              r.v[4] >= day(),
          ) &&
          !list(d, b, "route").some(
            (x) => !x.closed && x.vehicle === v.vehicle,
          ),
        "Select an available vehicle with valid documents",
      );
      record("route", {
        sold: 0,
        onboard: q,
        returned: 0,
        collected: 0,
        banked: 0,
      });
      move(d, k, b, 0, id, q);
      break;
    }
    case "Route delivery": {
      const r = get("route", v.route);
      check(
        q <= r.onboard && !d.reg[12].some((x) => key(x.v[0]) === key(id)),
        "Check load and invoice reference",
      );
      move(d, r.sku, b, 0, id, -q);
      post(d, {
        i: 11,
        branch: b,
        id,
        form: 0,
        data: {
          client: r.customer,
          item: r.sku,
          quantity: q,
          price: r.price,
          delivery: "Delivery",
        },
      });
      d.reg[12][0].route = r.id;
      r.sold += q;
      r.onboard -= q;
      break;
    }
    case "Route collection": {
      const r = get("route", v.route),
        inv = d.reg[12].find(
          (x) => x.branch === b && x.route === r.id && x.v[0] === v.invoice,
        );
      check(
        inv &&
          n > 0 &&
          n <= inv.v[4] &&
          !d.reg[20].some((x) => key(x.v[0]) === key(id)),
        "Check invoice, reference and balance",
      );
      inv.v[3] = round(inv.v[3] + n);
      inv.v[4] = round(inv.v[4] - n);
      add(d, 20, [id, "Route cash", n, 0, n, "Collected"], b, {
        invoice: v.invoice,
        route: r.id,
      });
      entry("Cash in transit", "Receivables", n);
      r.collected = round(r.collected + n);
      break;
    }
    case "Route deposit": {
      const r = get("route", v.route);
      check(n > 0 && n <= round(r.collected - r.banked), "Check route cash");
      bank(n, "Route deposit");
      entry("Bank", "Cash in transit", n);
      r.banked = round(r.banked + n);
      break;
    }
    case "Route unload": {
      const r = get("route", v.route);
      check(q <= r.onboard, "Unload exceeds stock");
      move(d, r.sku, b, 0, r.id, -q);
      r.returned += q;
      r.onboard -= q;
      break;
    }
    case "Close route": {
      const r = get("route", v.route);
      check(
        !r.onboard &&
          r.sold + r.returned === r.quantity &&
          r.collected === r.banked,
        "Unload stock and deposit cash first",
      );
      r.closed = true;
      break;
    }
    case "Transfer loss": {
      const r = d.reg[8].find((x) => x.branch === b && x.v[0] === v.transfer);
      check(r && q <= r.v[5], "Loss exceeds goods in transit");
      r.v[5] -= q;
      r.lost = (r.lost || 0) + q;
      entry(
        "Transit loss",
        "Inventory",
        round(q * product(d, r.sku, b).cost),
        v.transfer,
      );
      break;
    }
    case "Site dispatch": {
      check(
        v.destination !== b &&
          branches(d).includes(v.destination) &&
          !d.reg[8].some((x) => key(x.v[0]) === key(id)),
        "Check receiving site and transfer ID",
      );
      move(d, k, b, -q, id);
      add(d, 8, [id, b, v.destination, q, 0, q], b, { sku: k, site: true });
      break;
    }
    case "Site receipt": {
      const r = d.reg[8].find(
        (x) => x.site && x.v[2] === b && x.v[0] === v.shipment,
      );
      check(
        r && q <= r.v[5] && v.damaged <= q,
        "Check outstanding and damaged quantities",
      );
      if (!balance(d, r.sku, b)) {
        const src = product(d, r.sku, r.branch);
        check(src, "Source item missing");
        if (!product(d, r.sku, b))
          add(d, 6, [...src.v.slice(0, 5), "Private"], b, {
            cost: src.cost,
            trade: src.trade,
            pack: src.pack,
            category: src.category,
          });
        add(d, 7, [r.sku, 0, 0, 0, 0, 0], b);
      }
      move(d, r.sku, b, q, r.v[0], 0, v.damaged);
      r.v[4] += q;
      r.v[5] -= q;
      break;
    }
    case "Production batch": {
      const { units, value, shortage } = requirements(d, b, v);
      check(
        !shortage &&
          v.component !== v.output &&
          v.good + v.scrap === v.planned &&
          value > 0 &&
          value === v.finished_value,
        "Reconcile BOM, availability, output, scrap and finished cost",
      );
      record("batch", { units, value, average: round(value / v.good) });
      move(d, v.component, b, -units, id);
      move(d, v.output, b, v.good, id);
      entry("Work in progress", "Inventory", round(units * v.unit_cost));
      entry("Work in progress", "Conversion applied", v.conversion);
      entry("Inventory", "Work in progress", value);
      product(d, v.output, b).cost = round(value / v.good);
      break;
    }
    case "Certify milestone": {
      check(
        n > v.retention &&
          !d.reg[12].some((x) => key(x.v[0]) === key(id)) &&
          !list(d, b, "milestone").some(
            (x) => key(x.certificate) === key(v.certificate),
          ),
        "Check certificate and retention",
      );
      const due = round(n - v.retention);
      record("milestone", { held: v.retention });
      add(d, 12, [id, v.customer, n, 0, due, day(14)], b, {
        retention: v.retention,
      });
      entry("Receivables", "Service revenue", due);
      entry("Retention", "Service revenue", v.retention);
      break;
    }
    case "Release retention": {
      const r = get("milestone", v.milestone),
        inv = d.reg[12].find((x) => x.branch === b && x.v[0] === r.id);
      check(n > 0 && n <= r.held && inv, "Check unreleased retention");
      r.held = round(r.held - n);
      inv.retention = r.held;
      inv.v[4] = round(inv.v[4] + n);
      entry("Receivables", "Retention", n, r.id);
      break;
    }
    case "Pay rate":
      check(v.hourly_rate > 0, "Use a positive hourly rate");
      d.payRate = v.hourly_rate;
      break;
    case "Hire employee": {
      check(
        d.reg[3].some(
          (x) => x.v[0] === v.member && x.v[1] === b && x.v[5] === "Active",
        ) &&
          !(d.activity || []).some((x) => x.member === v.member && !x.closed),
        "Choose an unassigned active member",
      );
      record("employee");
      add(d, 21, [id, "Roster", 0, 0, 0, 0], b, { name: v.employee });
      break;
    }
    case "Approved time": {
      const emp = get("employee", v.employee_id);
      check(
        v.period >= emp.start.slice(0, 7) && v.hours > 0 && v.hours <= 744,
        "Check employment period and hours",
      );
      record("time", { rate: d.payRate ?? 500 }, emp.id + "/" + v.period);
      break;
    }
    case "Payroll run": {
      const t = get("time", v.timesheet);
      get("employee", t.employee_id);
      const gross = round(t.hours * t.rate + t.allowance),
        net = round(gross - t.deductions);
      check(
        net > 0 &&
          !d.reg[21].some(
            (x) =>
              x.branch === b && x.v[0] === t.employee_id && x.v[1] === t.period,
          ),
        "Duplicate payroll or invalid net pay",
      );
      t.closed = true;
      record(
        "slip",
        {
          gross,
          net,
          employee_id: t.employee_id,
          period: t.period,
          deductions: t.deductions,
        },
        t.id,
      );
      add(
        d,
        21,
        [t.employee_id, t.period, t.hours, gross, t.deductions, net],
        b,
      );
      entry("Wages", "Payroll payable", net, t.id);
      entry("Wages", "Deductions payable", t.deductions, t.id);
      break;
    }
    case "Pay employee": {
      const t = get("slip", v.payslip);
      bank(-t.net, "Payroll");
      entry("Payroll payable", "Bank", t.net);
      t.closed = true;
      break;
    }
    case "Employee exit": {
      const e = get("employee", v.employee_id),
        m = d.reg[3].find((x) => x.v[0] === e.member && x.v[1] === b);
      check(
        m &&
          m.v[0] !== user &&
          v.exit_date >= e.start &&
          v.exit_date <= day() &&
          !d.activity.some(
            (x) => x.branch === b && x.employee_id === e.id && !x.closed,
          ),
        "Clear pending time and pay before exit",
      );
      m.v[5] = "Suspended";
      e.closed = true;
      e.exit = v.exit_date;
      break;
    }
    case "Budget approval":
      check(v.ceiling > 0, "Use a positive budget");
      record("budget", { available: v.ceiling });
      break;
    case "Expense settlement": {
      const r = get("budget", v.budget);
      check(
        n > 0 &&
          n <= r.available &&
          !list(d, b, "expense").some((x) => key(x.receipt) === key(v.receipt)),
        "Duplicate receipt or insufficient budget",
      );
      record("expense");
      r.available = round(r.available - n);
      bank(-n, "Expense");
      entry("Expenses", "Bank", n);
      break;
    }
    case "Tax estimate":
      check(v.rate <= 100, "Use a percentage up to 100");
      record("estimate", { tax: round((v.taxable * v.rate) / 100) });
      break;
    case "Asset acquisition":
      check(v.cost > v.residual, "Check residual value");
      record("asset", { book: v.cost, posted: [] });
      entry("Fixed assets", "Payables", v.cost);
      break;
    case "Depreciation": {
      const r = get("asset", v.asset_id);
      check(
        !r.posted.includes(v.period) &&
          r.posted.length < r.months &&
          v.period >= r.date.slice(0, 7) &&
          v.period <= day().slice(0, 7),
        "Check useful life and posting month",
      );
      const amount = round(
        r.posted.length === r.months - 1
          ? r.book - r.residual
          : (r.cost - r.residual) / r.months,
      );
      journal(
        d,
        b,
        r.id,
        "Depreciation",
        "Accumulated depreciation",
        amount,
        v.period + "-01",
      );
      r.book = round(r.book - amount);
      r.posted.push(v.period);
      break;
    }
    default:
      throw Error("Unknown transaction");
  }
}
