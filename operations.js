import {
  day,
  sum,
  round,
  check,
  add,
  move,
  local,
  product,
  balance,
  log,
  uid,
  number,
  journal,
  branches,
} from "./engine.js";
// Supplemental operations have their own inputs, calculated preview and scoped event history.
export const operations = [
  [
    "Verify ownership|Company code,Document reference,Owner,Expiry date",
    "Plan utilisation|Seat limit #,Monthly fee #,Months #",
    "Brand revision|Display name,Accent colour,Footer",
  ],
  [
    "Transfer between branches|SKU,Destination,Units #",
    "Holiday override|Branch,Closed date,Reason",
    "Link outlet|Branch,Parent branch,Delivery zone",
  ],
  [
    "Review device|Member,Device,Decision=Trusted/Revoked",
    "Expire invitation|Member,Reason",
  ],
  [
    "Simulate approval limit|Role,Amount #,Limit #",
    "Temporary permission|Role,Module number #,Action,Expiry date",
  ],
  [
    "Add business type|Type=Retailer/Wholesaler/Distributor/Importer/Manufacturer/Service provider,Industry,Verification reference",
    "Eligibility check|Audience=Households/Businesses/Government,Activity=Produce/Supply/Buy",
  ],
  [
    "Pack conversion|SKU,Pack size #,Packs #",
    "Bundle calculator|SKU,Units #,Second SKU,Other units #,Discount % #",
    "Variant and media|SKU,Colour,Size,Asset reference,Decision=Approved/Returned",
  ],
  [
    "Reorder proposal|SKU,Daily demand #,Lead days #,Reserve #",
    "Batch expiry|SKU,Batch,Expiry date",
  ],
  [
    "Bin capacity|Bin,Capacity #,Occupied #,Incoming #",
    "Pick and pack|SKU,Units #,Bin,Scan code,Carrier",
  ],
  [
    "Supplier invitation|Supplier,Requisition ID,Deadline date",
    "Revise purchase|PO,New quantity #,Reason",
    "Compare quotes|Supplier,Price #,Units #,Freight #",
  ],
  [
    "Supplier rating|Supplier,Delivered #,On time #,Accepted #",
    "Evidence renewal|Supplier,Document,Expiry date",
  ],
  [
    "Trade tier|SKU,Buyer group,Minimum #,Unit price #",
    "Partial dispatch|Order ID,Units #,Carrier",
    "Credit check|Buyer,New order #,Limit #",
  ],
  [
    "Estimate|Customer,SKU,Units #,Unit price #,Expiry date",
    "Delivery confirmation|Invoice,Proof,Receiver",
  ],
  [
    "Offline allocation|SKU,Register,Units #",
    "Return quota|SKU,Register,Units #",
    "Void receipt|Receipt ID,Reason",
  ],
  [
    "Cancel order|Receipt ID,Reason",
    "Delivery rule|Zone,Minimum basket #,Delivery fee #",
  ],
  [
    "Connection request|Supplier,Registration ID,Trade area",
    "Open dispute|Trade ID,Reason,Evidence",
    "Trade tier|SKU,Buyer group,Minimum #,Unit price #",
  ],
  [
    "Customer segment|Customer,Segment,Note",
    "Service note|Customer,Reference,Note",
  ],
  [
    "Tier threshold|Tier,Points #,Expiry days #",
    "Create voucher|Voucher,Value #,Expiry date",
    "Referral code|Customer,Referral,Expiry date",
  ],
  [
    "Material requirements|BOM,Output units #,Available units #",
    "Lot trace|Lot,Source batch,Operator",
  ],
  [
    "Depreciation|Asset,Cost #,Residual #,Months #,Cost centre",
    "Tax profile|Name,Rate % #,Effective date",
    "Account mapping|Code,Account,Cost centre",
  ],
  [
    "Chargeback|Payment,Amount #,Reason",
    "Payment intent|Invoice,Amount #,Method=Cash/Card/QR",
    "Statement row|Bank reference,Amount #,Receipt",
  ],
  [
    "Overtime approval|Employee,Hours #,Hourly rate #,Multiplier #",
    "Commission|Employee,Sales #,Rate % #",
    "Roster|Employee,Shift date,Start,End",
  ],
  [
    "Stop sequence|Trip,Orders,Zone,Distance km #,Transport cost #",
    "Delivery proof|Trip,Reference,Recipient,Proof",
  ],
  [
    "Fuel log|Vehicle,Litres #,Cost #,Distance km #",
    "Disposal|Vehicle,Disposal date,Reason",
    "Asset tag|Vehicle,Tag,Category",
  ],
  [
    "Replenishment|Partner,SKU,Quantity #",
    "Standards review|Partner,Score #,Notes",
    "Partner assortment|Partner,SKU,Start date",
  ],
  [
    "Flash allocation|SKU,Quota #,Campaign",
    "Campaign bundle|Campaign,SKU,Minimum #,Discount % #",
  ],
  [
    "Escalate case|Case,Priority=Normal/Urgent,Cause",
    "Warranty repair|Case,Serial,Workshop,Due date",
    "Credit memo|Invoice,Amount #,Reason",
  ],
  [
    "Compare periods|From date,To date,Previous start date",
    "Save filter|Name,Module,Scope,Search term",
  ],
  [
    "Reorder check|SKU,Minimum #,Target #",
    "Anomaly check|SKU,Maximum quantity #",
    "Feedback|Request,Rating #,Comments",
  ],
  [
    "Retention hold|Event,Case reference,Until date",
    "Review sign-ins|Member,Threshold #",
    "End support|Ticket,Reason",
  ],
  [
    "Custom field|Module number #,Field name,Type=Text/Number/Date",
    "Regional preference|Locale=en-LK/si-LK/ta-LK,Time zone,Date format",
    "Preview change|Setting,Current value,Proposed value,Reason",
  ],
];
export function extra(d, m, b, title, values) {
  const [k, x, y, z, w] = values,
    l = local(d.reg[m], b);
  const row = (n, key = k) => {
    const r = local(d.reg[n], b).find((a) => a.v[0] === key || a.id === key);
    check(r, "Reference not found in " + b);
    return r;
  };
  const p = () => row(6);
  const price = () => p().v[4],
    id = uid();
  const events = (d.events ??= []);
  let result = "Recorded";
  switch (title) {
    case "Verify ownership":
      check(k === d.key && z >= day(), "Check code and expiry");
      d.reg[1][0].v[2] = "Verified";
      d.ownerExpiry = z;
      break;
    case "Plan utilisation":
      check(k > 0, "Enter available seats");
      result = d.reg[3].length + " / " + k + " seats · LKR " + round(x * y);
      break;
    case "Brand revision":
      d.profile.brand = k;
      d.profile.accent = x;
      d.settings[1] = { ...d.settings[1], "receipt footer": y };
      break;
    case "Transfer between branches": {
      check(
        b !== x && branches(d).includes(x) && y > 0,
        "Choose another open outlet and positive quantity",
      );
      const item = p();
      move(d, k, b, -y, id);
      if (!product(d, k, x)) {
        add(d, 6, [...item.v], x, {
          trade: item.trade,
          cost: item.cost,
          category: item.category,
        });
        add(d, 7, [k, 0, 0, 0, 0, 0], x);
      }
      move(d, k, x, y, id);
      result = y + " transferred";
      break;
    }
    case "Holiday override":
      row(2).holiday = x;
      break;
    case "Link outlet":
      check(k !== x && branches(d).includes(x), "Choose a different parent");
      row(2).parent = x;
      row(2).v[2] = y;
      break;
    case "Review device":
      row(3);
      d.devices.push({ branch: b, device: x, register: k, group: y });
      break;
    case "Expire invitation":
      check(
        !["Owner", "Company admin"].includes(row(3).v[2]),
        "Protected account",
      );
      row(3).v[5] = "Expired";
      break;
    case "Simulate approval limit":
      result = x <= y ? "Within limit" : "Independent approval required";
      break;
    case "Temporary permission":
      check(
        x > 0 && x <= 30 && x !== 15 && z >= day() && !/owner/i.test(k),
        "Restricted role, resource or expiry",
      );
      add(d, 4, [k, String(x), y, b, "Allow", 1], b, { until: z });
      break;
    case "Add business type":
      d.types = [...new Set([d.sector, ...(d.types || []), k])];
      result = d.types.join(", ");
      break;
    case "Eligibility check":
      result =
        k === "Households"
          ? x === "Produce"
            ? "D2C"
            : "B2C"
          : k === "Businesses"
            ? x === "Buy"
              ? "B2B Buy"
              : "B2B Sell"
            : "B2G";
      break;
    case "Pack conversion":
      check(
        x > 0 && Number.isInteger(x) && Number.isInteger(y) && y > 0,
        "Use positive whole packs",
      );
      p().pack = x;
      result = x * y + " base units";
      break;
    case "Bundle calculator":
      check(w <= 100, "Discount too high");
      result =
        "LKR " + round((price() * x + row(6, y).v[4] * z) * (1 - w / 100));
      break;
    case "Variant and media":
      p().variant = x + " / " + y;
      p().media = w === "Approved" ? z : "Pending";
      break;
    case "Reorder proposal":
      result = Math.max(0, x * y + z - row(7).v[5]) + " units required";
      break;
    case "Batch expiry":
      row(7).batch = x;
      row(7).expires = y;
      break;
    case "Bin capacity":
      check(y + z <= x, "Not enough capacity");
      result = x - y - z + " spaces remain";
      break;
    case "Pick and pack":
      check(
        p().v[2] === z && row(7).v[5] >= x,
        "Check barcode and available quantity",
      );
      result = "Pack verified · " + w;
      break;
    case "Supplier invitation":
      check(row(10).v[5] === "Active", "Supplier on hold");
      result = "Local draft · no email sent";
      break;
    case "Revise purchase": {
      const r = row(9);
      check(!r.lines && x >= r.v[3], "Check receipts or linked trade");
      r.v[2] = x;
      break;
    }
    case "Compare quotes":
      check(y > 0, "Quantity required");
      result = "LKR " + round((x + z) / y) + " per unit";
      break;
    case "Supplier rating":
      check(x > 0 && y <= x && z <= x, "Check delivered quantities");
      row(10).v[3] = round((y * 100) / x) + "%";
      result = round((50 * (y + z)) / x) + " / 100";
      break;
    case "Evidence renewal":
      row(10).v[4] = y;
      break;
    case "Trade tier":
      check(y > 0 && z > 0, "Positive rate and minimum required");
      p().tier = { name: x, min: y, price: z };
      break;
    case "Partial dispatch": {
      const r = row(11);
      check(
        !r.buyer &&
          x > 0 &&
          r.v[2] >= x &&
          ["Reserved", "Released"].includes(r.v[5]),
        "Check open quantity",
      );
      move(d, r.sku, b, -x, id, -x);
      r.v[2] -= x;
      r.v[4] = round(r.v[2] * r.v[3]);
      if (!r.v[2]) r.v[5] = "Dispatched";
      const net = round(x * r.v[3]);
      add(d, 12, [id, r.v[1], net, 0, net, day(30)], b);
      journal(d, b, id, "Receivables", "Wholesale sales", net);
      result = "Delivery note " + id;
      break;
    }
    case "Credit check":
      result =
        sum(
          l
            .filter((r) => r.v[1] === k && r.v[5] !== "Cancelled")
            .map((r) => r.v[4]),
        ) +
          x <=
        y
          ? "Within credit limit"
          : "Credit hold";
      break;
    case "Estimate":
      row(6, x);
      result = "Quote " + id + " · LKR " + round(y * z);
      break;
    case "Delivery confirmation":
      row(12).delivered = day();
      break;
    case "Offline allocation":
      check(y > 0, "Enter positive units");
      move(d, k, b, 0, id, y);
      result = y + " units reserved";
      break;
    case "Return quota":
      check(
        y > 0 &&
          sum(
            events
              .filter(
                (e) => e.branch === b && e.values[0] === k && e.values[1] === x,
              )
              .map((e) =>
                e.title === "Offline allocation"
                  ? e.values[2]
                  : e.title === "Return quota"
                    ? -e.values[2]
                    : 0,
              ),
          ) >= y,
        "Quota exceeded",
      );
      move(d, k, b, 0, id, -y);
      break;
    case "Void receipt":
    case "Cancel order": {
      const s = d.sales.find((s) => s.branch === b && s.id === k);
      check(
        s &&
          !s.refunds &&
          (m === 13
            ? s.channel === "Point of sale" && s.stage === "Completed"
            : s.channel === "Retail store" && s.stage === "Confirmed"),
        "Use an eligible unreturned transaction",
      );
      for (const line of s.lines) move(d, line.sku, b, line.q, id);
      const entries = d.reg[19].filter((r) => r.v[5] === k);
      for (const r of entries.filter((x) => x.v[2] > 0)) {
        const match = entries.find((y) => y.v[0] === r.v[0] && y.v[3]);
        check(match && !r.reversed, "Already reversed");
        journal(d, b, id, match.v[1], r.v[1], r.v[2]);
        r.reversed = match.reversed = true;
      }
      s.stage = "Cancelled";
      s.refunds = s.total;
      row(12).refunds = s.total;
      d.points += s.redeem - s.earned;
      const v = events.find(
        (e) => e.title === "Create voucher" && e.result === "Redeemed on " + k,
      );
      if (v) v.result = "Available";
      if (s.slot) {
        const slot = d.orders.find((e) => e.id === s.slot);
        if (slot) slot.used = Math.max(0, slot.used - 1);
      }
      if (m === 13) row(13).v[4] = "Void";
      const pay = d.reg[20].find((r) => r.v[0] === k);
      if (pay) pay.v[5] = "Reversed";
      result = "Reversed · " + id;
      break;
    }
    case "Delivery rule":
      d.delivery = { zone: k, min: x, fee: y };
      break;
    case "Connection request":
      check(d.owner && row(10).v[5] === "Active", "Active supplier required");
      d.connections = [...new Set([...d.connections, k])];
      result = "Approved by sample counterparty";
      break;
    case "Open dispute":
      row(15).v[5] = "Disputed";
      break;
    case "Customer segment":
      row(16).v[1] = x;
      break;
    case "Service note":
      row(16).note = y;
      break;
    case "Tier threshold":
      result =
        d.points >= x
          ? "Eligible · " + k
          : "Needs " + (x - d.points) + " points";
      break;
    case "Create voucher":
      check(
        x > 0 &&
          y >= day() &&
          !events.some((e) => e.title === title && e.values[0] === k),
        "Check voucher details",
      );
      result = "Available";
      break;
    case "Referral code":
      row(16);
      check(
        y >= day() &&
          !events.some((e) => e.title === title && e.values[1] === x),
        "Check code and expiry",
      );
      result = "Valid until " + y;
      break;
    case "Material requirements": {
      const r = row(18);
      check(r.bom, "Use a BOM reference");
      result =
        r.component +
        " · " +
        r.v[2] * x +
        " required · " +
        Math.max(0, r.v[2] * x - y) +
        " short";
      break;
    }
    case "Lot trace":
      row(18).origin = x;
      break;
    case "Depreciation":
      check(x > y && z > 0, "Check residual and term");
      result =
        journal(
          d,
          b,
          id,
          "Depreciation expense",
          "Accumulated depreciation",
          round((x - y) / z),
        ) +
        " · LKR " +
        round((x - y) / z) +
        " per month";
      break;
    case "Tax profile":
      check(x <= 100, "Rate exceeds 100%");
      d.tax = { name: k, rate: x, date: y };
      break;
    case "Account mapping":
      result = "Mapped to " + y;
      break;
    case "Chargeback":
      check(
        x > 0 && x <= row(20).v[2] && row(20).v[5] !== "Disputed",
        "Check payment amount",
      );
      row(20).v[5] = "Disputed";
      break;
    case "Payment intent":
      check(x <= row(12).v[4] && x > 0, "Check unpaid amount");
      result = "Awaiting payment";
      break;
    case "Statement row":
      result =
        row(20, y).v[4] === x
          ? "Matched"
          : "Difference " + round(x - row(20, y).v[4]);
      break;
    case "Overtime approval":
      row(21);
      result = "LKR " + round(x * y * z);
      break;
    case "Commission":
      row(21);
      check(y <= 100, "Invalid commission rate");
      result = "LKR " + round((x * y) / 100);
      break;
    case "Roster":
      row(21).shift = x + " " + y + " – " + z;
      break;
    case "Stop sequence": {
      const r = row(22);
      check(!r.v[3] && !r.v[4], "Select an unstarted route");
      r.v[2] = x.split(",").filter(Boolean).length;
      r.cost = w;
      r.km = z;
      break;
    }
    case "Delivery proof":
      row(22).proof = z;
      break;
    case "Fuel log": {
      const r = row(23);
      check(x > 0 && z > 0, "Check litres and distance");
      r.km = (r.km || 0) + z;
      r.fuel = (r.fuel || 0) + y;
      r.v[1] += z;
      result = round(z / x) + " km/L · LKR " + round(y / z) + "/km";
      break;
    }
    case "Disposal":
      row(23).v[5] = "Retired";
      break;
    case "Asset tag":
      row(23).tag = x;
      break;
    case "Replenishment":
    case "Standards review":
    case "Partner assortment":
      check(row(24).expiry >= day(), "Renew agreement");
      result = "Partner record " + id;
      break;
    case "Flash allocation":
      check(row(7).v[5] >= x, "Quota exceeds stock");
      row(25, y).cap = x;
      break;
    case "Campaign bundle":
      check(z <= 100, "Invalid discount");
      row(25).bundle = { sku: x, min: y, rate: z };
      break;
    case "Escalate case":
      row(26).priority = x;
      break;
    case "Warranty repair":
      row(26).workshop = y;
      row(26).deadline = z;
      break;
    case "Credit memo":
      check(x > 0 && row(12).v[4] >= x, "Check unpaid balance");
      row(12).v[4] -= x;
      row(12).credits = (row(12).credits || 0) + x;
      journal(d, b, id, "Returns", "Receivables", x);
      result = "CN-" + id;
      break;
    case "Compare periods": {
      check(x >= k && y < k, "Check time windows");
      const measure = (a, end) =>
        sum(
          local(d.sales, b)
            .filter((s) => s.date >= a && s.date <= end)
            .map((s) => s.total - (s.refunds || 0)),
        );
      result =
        "LKR " +
        measure(k, x) +
        " vs " +
        measure(
          y,
          new Date(Date.parse(y) + Date.parse(x) - Date.parse(k))
            .toISOString()
            .slice(0, 10),
        );
      break;
    }
    case "Save filter":
      result = "Saved · " + x;
      break;
    case "Reorder check":
      result =
        row(7).v[5] < x
          ? Math.max(0, y - row(7).v[5]) + " units suggested"
          : "Above minimum";
      break;
    case "Anomaly check":
      result = row(7).v[1] > x ? "Review stock" : "Within range";
      break;
    case "Feedback":
      row(28);
      check(x <= 5, "Rate from 0 to 5");
      break;
    case "Retention hold":
      row(29).hold = y;
      break;
    case "Review sign-ins":
      result =
        sum(l.map((r) => +(r.v[1] === k && r.v[4] === "Denied"))) >= x
          ? "Review required"
          : "Below threshold";
      break;
    case "End support": {
      const target = l.find((r) => r.v[3] === k && r.until);
      check(target, "Ticket not found");
      target.until = Date.now();
      target.v[4] = "Ended";
      break;
    }
    case "Custom field":
      check(
        !events.some(
          (e) =>
            e.title === title &&
            e.branch === b &&
            e.values[0] === k &&
            e.values[1] === x,
        ) &&
          k > 0 &&
          k <= 30 &&
          Number.isInteger(k) &&
          !["__proto__", "constructor", "prototype"].includes(x),
        "Invalid field",
      );
      result = "Added to new requests";
      break;
    case "Regional preference":
      d.locale = k;
      result = new Intl.DateTimeFormat(k, { timeZone: x }).format(new Date());
      break;
    case "Preview change":
      result = x === y ? "No change" : "Proposed · " + x + " → " + y;
      break;
    default:
      throw Error("Unknown operation");
  }
  events.unshift({ id, m, branch: b, title, values, result, date: day() });
  log(d, catalog[m - 1][11], title, id, b);
  return result;
}
