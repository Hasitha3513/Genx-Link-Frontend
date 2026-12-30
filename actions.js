import {
  log,
  add,
  day,
  uid,
  check,
  product,
  move,
  receive,
  money,
  journal,
  sum,
  number,
  round,
  branches,
  privateAccess,
  active,
} from "./engine.js";
export function choices(m, r, d) {
  const v = r.v;
  switch (m) {
    case 1:
      return ["Edit profile", "Subscription"];
    case 2:
      return [
        v[5] === "Open" ? "Close outlet" : "Reopen outlet",
        "Trading hours",
      ];
    case 3:
      return ["Owner", "Company admin"].includes(v[2])
        ? []
        : [v[5] === "Active" ? "Disable" : "Enable", "Extend membership"];
    case 4:
      return [v[4] === "Allow" ? "Deny" : "Allow"];
    case 5:
      return [v[5] === "Yes" ? "Disable channel" : "Enable channel"];
    case 6:
      return ["Set prices", v[5] === "Archived" ? "Restore" : "Archive"];
    case 7:
      return ["Receive stock", "Quarantine", "Release blocked", "Set buffer"];
    case 8:
      return v[5] && !r.site ? ["Receive transfer"] : [];
    case 9:
      return [
        ...(v[3] < v[2] && (!r.seller || r.shipping === "Dispatched")
          ? ["Receive goods"]
          : []),
        ...(r.grn && r.v[3] > r.v[4] ? ["Match invoice"] : []),
      ];
    case 10:
      return [
        v[5] === "Active" ? "Hold supplier" : "Activate supplier",
        "Renew contract",
        ...(d.owner
          ? [d.connections.includes(v[0]) ? "Disconnect" : "Connect supplier"]
          : []),
      ];
    case 11:
      return v[5] === "Reserved" || v[5] === "Released"
        ? ["Dispatch", "Cancel order"]
        : [];
    case 12:
      return v[4] ? ["Record payment"] : [];
    case 13:
      return [];
    case 14:
      return [v[5] === "Published" ? "Unpublish" : "Publish"];
    case 15:
      return v[5] === "Offered"
        ? ["Accept quote", "Decline"]
        : v[5] === "Pending"
          ? ["Make offer"]
          : [];
    case 16:
      return [
        v[4] === "Yes" ? "Withdraw consent" : "Record consent",
        "Assign agent",
      ];
    case 17:
      return [];
    case 18:
      return v[5] === "Hold" ? ["Release batch", "Reject batch"] : [];
    case 19:
      return r.reversed ? [] : ["Reverse journal"];
    case 20:
      return v[5] === "Matched" ? [] : ["Reconcile"];
    case 21:
      return v[1] === "Roster"
        ? ["Record attendance", "Record leave"]
        : r.released
          ? []
          : ["Release payslip"];
    case 22:
      return [
        ...(v[3] + v[4] < v[2] ? ["Reassign vehicle"] : []),
        ...(v[4] && !r.retry ? ["Retry failed stops"] : []),
        ...(v[5] ? ["Settle COD"] : []),
        ...(v[3] + v[4] < v[2] ? ["Record stop"] : []),
      ];
    case 23:
      if (v[5] === "Retired") return [];
      return [
        v[5] === "Workshop" ? "Release vehicle" : "Service hold",
        "Update meter",
        "Renew licence",
        "Renew insurance",
      ];
    case 24:
      return [
        "Renew agreement",
        r.sharing ? "Stop sharing" : "Allow aggregate sharing",
      ];
    case 25:
      return [
        ...(!r.coupon && v[5] === "Active" ? ["Preview delivery"] : []),
        v[5] === "Active" ? "Pause" : "Activate",
      ];
    case 26:
      return v[4] === "Inspect" ? ["Resolve case"] : [];
    case 27:
      return ["Refresh report"];
    case 28:
      return ["Review suggestion"];
    case 29:
      return v[4] === "Open" ? ["Resolve incident"] : [];
    case 30:
      return ["Propose change"];
    default:
      return [];
  }
}
export function execute(d, m, id, act, val) {
  const r = d.reg[m].find((y) => y.id === id);
  check(r && choices(m, r, d).includes(act), "Action unavailable");
  const v = r.v,
    b = r.branch,
    k = v[0],
    n = Number(val),
    ref = act + " " + id;
  const positive = () =>
    check(n > 0 && Number.isFinite(n), "Enter a positive number");
  switch (act) {
    case "Close outlet":
      check(
        branches(d).length > 1 &&
          !d.shifts[k] &&
          !d.reg[8].some((x) => x.branch === k && x.v[5]) &&
          !d.holds.some((x) => x.branch === k),
        "Keep one outlet open and resolve shifts, holds and transfers",
      );
      v[5] = "Closed";
      break;
    case "Reopen outlet":
      v[5] = "Open";
      break;
    case "Trading hours":
      v[4] = val;
      break;
    case "Disable":
    case "Enable":
      check(!k.startsWith("admin."), "Default demo administrator is reserved");
      v[5] = act === "Disable" ? "Revoked" : "Active";
      break;
    case "Extend membership":
      v[4] = val;
      break;
    case "Deny":
    case "Allow":
      v[4] = act;
      v[5]++;
      break;
    case "Enable channel":
    case "Disable channel": {
      const c = v[2] === "B2B" ? v[2] + " " + v[3] : v[2];
      check(v[4] === "Approved", "Request channel approval first");
      v[5] = act === "Enable channel" ? "Yes" : "No";
      d.channels = d.channels.filter((x) => x !== c);
      if (v[5] === "Yes") d.channels.push(c);
      break;
    }
    case "Set prices": {
      const [retail, trade, cost] = val.split(",").map(Number);
      check(
        retail > 0 && trade >= 0 && cost >= 0,
        "Enter retail, wholesale and cost",
      );
      check(
        trade === 0 || active(d, "B2B Sell"),
        "Wholesale selling is disabled",
      );
      r.trade = trade;
      r.cost = cost;
      v[4] = retail;
      if (v[5] === "Draft") v[5] = "POS";
      break;
    }
    case "Archive":
    case "Restore":
      v[5] = act === "Archive" ? "Archived" : "POS";
      d.reg[14].filter((x) => x.sku === k).forEach((x) => (x.v[5] = "Hidden"));
      break;
    case "Receive stock":
      positive();
      move(d, k, b, n, ref);
      break;
    case "Quarantine":
    case "Release blocked":
      positive();
      move(d, k, b, 0, ref, 0, act === "Quarantine" ? n : -n);
      break;
    case "Set buffer":
      check(n >= 0 && n <= v[1] - v[2] - v[3], "Invalid buffer");
      v[4] = n;
      v[5] = v[1] - v[2] - v[3] - n;
      move(d, k, b, 0, ref);
      break;
    case "Receive goods":
      receive(d, r, n);
      break;
    case "Hold supplier":
    case "Activate supplier":
      v[5] = v[5] === "Active" ? "Hold" : "Active";
      if (v[5] === "Hold") d.connections = d.connections.filter((x) => x !== k);
      break;
    case "Renew contract":
      v[4] = val;
      break;
    case "Connect supplier":
      check(v[5] === "Active", "Supplier on hold");
      d.connections.push(k);
      break;
    case "Disconnect":
      d.connections = d.connections.filter((x) => x !== k);
      break;
    case "Dispatch":
    case "Cancel order": {
      const sent = act === "Dispatch";
      for (const item of r.lines || [{ sku: r.sku, q: v[2] }])
        move(d, item.sku, b, sent ? -item.q : 0, ref, -item.q);
      v[5] = sent ? "Dispatched" : "Cancelled";
      if (sent) {
        const lines = (r.lines || [{ sku: r.sku, q: v[2], price: v[3] }]).map(
          (l) => ({ ...l, cost: product(d, l.sku, b)?.cost || 0 }),
        );
        add(d, 12, [k, v[1], v[4], 0, v[4], day(30)], b, {
          lines,
          channel: "Wholesale",
        });
        d.sales.unshift({
          id: k,
          client: v[1],
          branch: b,
          lines,
          date: day(),
          total: v[4],
          channel: "Wholesale",
          stage: "Dispatched",
          method: "Credit",
          earned: 0,
        });
        const cost = sum(lines.map((l) => l.cost * l.q));
        if (cost) journal(d, b, k, "Cost of sales", "Inventory", cost);
        journal(d, b, k, "Receivables", "Wholesale sales", v[4]);
      }
      break;
    }
    case "Publish":
    case "Unpublish":
      check(
        active(d, r.channel) && product(d, r.sku, b).v[5] !== "Archived",
        "Check product and channel",
      );
      v[5] = v[5] === "Published" ? "Hidden" : "Published";
      break;
    case "Accept quote":
      check(
        privateAccess(d) &&
          active(d, "B2B Buy") &&
          v[4] >= day() &&
          d.connections.includes(v[1]),
        "Check quote validity and ownership",
      );
      v[5] = "Accepted";
      add(d, 9, [k, v[1], v[2], 0, 0, 0], b, { cost: v[3], sku: r.sku });
      break;
    case "Decline":
      v[5] = "Declined";
      break;
    case "Withdraw consent":
    case "Record consent":
      v[4] = v[4] === "Yes" ? "No" : "Yes";
      if (v[4] === "No")
        for (const campaign of d.reg[25].filter(
          (x) => x.branch === b && x.audience,
        ))
          campaign.audience = campaign.audience.filter((x) => x !== k);
      d.reg[25]
        .filter((x) => !x.coupon && x.branch === b)
        .forEach(
          (x) =>
            (x.v[2] = d.reg[16].filter(
              (y) => y.branch === b && y.v[4] === "Yes",
            ).length),
        );
      break;
    case "Assign agent":
      v[3] = val;
      break;
    case "Release batch":
      move(d, r.sku, b, v[3], ref);
      v[5] = "Released";
      break;
    case "Reject batch":
      v[5] = "Rejected";
      break;
    case "Record attendance":
      positive();
      v[2] += n;
      break;
    case "Record leave":
      positive();
      r.leave = (r.leave || 0) + n;
      break;
    case "Release payslip":
      r.released = true;
      break;
    case "Retry failed stops":
      r.retry = uid();
      add(d, 22, [r.retry, v[1], v[4], 0, 0, 0], b, { original: k });
      break;
    case "Reassign vehicle": {
      const vehicle = d.reg[23].find((x) => x.branch === b && x.v[0] === val);
      check(
        vehicle &&
          val !== r.vehicle &&
          vehicle.v[5] === "Available" &&
          vehicle.v[3] >= day() &&
          vehicle.v[4] >= day(),
        "Use a different available vehicle with valid documents",
      );
      (r.assignments ??= []).push({ from: r.vehicle, to: val, date: day() });
      log(
        d,
        "Dispatcher",
        "Reassigned " + k,
        (r.vehicle || "Unassigned") + " → " + val,
        b,
      );
      r.vehicle = val;
      break;
    }
    case "Settle COD":
      add(d, 20, [ref, "Cash", v[5], 0, v[5], "Matched"], b);
      v[5] = 0;
      break;
    case "Service hold":
    case "Release vehicle":
      if (v[5] === "Available") r.holdStart = Date.now();
      else {
        r.downtime =
          (r.downtime || 0) + (Date.now() - (r.holdStart || Date.now()));
        delete r.holdStart;
      }
      v[5] = v[5] === "Available" ? "Workshop" : "Available";
      break;
    case "Update meter":
      check(n >= v[1], "Meter cannot decrease");
      v[1] = n;
      break;
    case "Renew licence":
      v[3] = val;
      break;
    case "Renew insurance":
      v[4] = val;
      break;
    case "Renew agreement":
      r.expiry = val;
      break;
    case "Allow aggregate sharing":
    case "Stop sharing":
      r.sharing = !r.sharing;
      break;
    case "Preview delivery": {
      check(
        (!r.start || r.start <= day()) && (!r.end || r.end >= day()),
        "Check campaign dates",
      );
      r.audience = d.reg[16]
        .filter((x) => x.branch === b && x.v[4] === "Yes")
        .map((x) => x.v[0]);
      v[2] = r.audience.length;
      r.preview = day();
      break;
    }
    case "Pause":
    case "Activate":
      v[5] = v[5] === "Active" ? "Paused" : "Active";
      break;
    case "Refresh report":
      v[4] = day();
      v[5] = "Ready";
      break;
    case "Resolve incident":
      v[4] = "Resolved";
      break;
    default:
      throw Error("Open the linked form.");
  }
  log(d, catalog[m - 1][11], act, k, b);
}
