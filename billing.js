import { day, log, check, uid, round } from "./engine.js";
export function issue(d, { start, end, due, amount }) {
  check(
    start &&
      end &&
      start <= end &&
      due >= day() &&
      +amount > 0 &&
      Number.isFinite(+amount),
    "Check coverage dates, due date and fee",
  );
  const docs = (d.billing ??= []);
  check(
    !docs.some((x) => x.start <= end && x.end >= start && x.state !== "Void"),
    "An invoice already covers this period",
  );
  const inv = {
    id: "SUB-" + d.key + "-" + uid(),
    date: day(),
    company: d.name,
    contact: d.profile.contact,
    registration: d.profile.registration,
    plan: d.reg[1][0].v[3],
    start,
    end,
    due,
    amount: round(+amount),
    state: "Issued",
  };
  docs.unshift(inv);
  log(d, "Platform", "Issued subscription invoice", inv.id);
  return inv.id;
}
export function settle(d, id, state) {
  const inv = d.billing.find((x) => x.id === id);
  check(
    inv?.state === "Issued" && ["Paid", "Void"].includes(state),
    "Invoice already closed",
  );
  inv.state = state;
  inv.closed = day();
  if (state === "Paid" && d.reg[1][0].v[4] < inv.end)
    d.reg[1][0].v[4] = inv.end;
  log(d, "Platform", "Subscription " + state, id);
}
