import { make, day, post, checkout } from "./engine.js";
export function examples() {
  const d = make(),
    a = day(),
    b = day(10),
    h = "TEA-01",
    z = "Colombo",
    t = "Hill Tea",
    c = "S. Perera",
    p = "EMP-9",
    v = "V-42",
    u = "Partner",
    k = "INV-88";
  d.owner = true;
  const submit = (m, values, form = 0) =>
    post(d, {
      i: m - 1,
      id: "R" + m,
      form,
      branch: z,
      data: Object.fromEntries(values.map((x, i) => [i, x])),
    });
  submit(3, ["tester", "LR", "E1", "Cashier", z]);
  submit(18, [h, "1", "CIN-02", "10", "Box"]);
  submit(22, ["R1", v, "D", a, "10"]);
  submit(24, [u, "West", a, b, "5"]);
  submit(29, ["LR", "Reason", "15", "T1"], 1);
  const buy = (channel) =>
    checkout(d, { b: z, channel, cart: { [h]: 1 }, method: "Cash", client: c })
      .id;
  const pos = buy("Point of sale"),
    web = buy("Retail store");
  return {
    d,
    inputs: [
      [
        ["LR", "DOC", "Sample", b],
        [5, 200, 3],
        ["Shop", "#234abc", "Visit again"],
      ],
      [
        [h, "Kandy", 3],
        [z, b, "Break"],
        [z, "Kandy", "West"],
      ],
      [
        ["tester.LR", "D1", "Trusted"],
        ["tester.LR", "Test"],
      ],
      [
        ["Cashier", 150, 100],
        ["Cashier", 7, "View", b],
      ],
      [
        ["Importer", "Food", "Certificate"],
        ["Businesses", "Buy"],
      ],
      [
        [h, 20, 8],
        [h, 2, "CIN-02", 1, 10],
        [h, "Red", "L", "image", "Approved"],
      ],
      [
        [h, 50, 4, 1],
        [h, "LOT", b],
      ],
      [
        ["A", 30, 20, 5],
        [h, 2, "A", "200103", "Courier"],
      ],
      [
        [t, "Q1", b],
        ["PO-41", 12, "Order"],
        [t, 4500, 5, 500],
      ],
      [
        [t, 10, 10, 9],
        [t, "Permit", b],
      ],
      [
        [h, "Retail", 20, 650],
        ["SO-82", 2, "Courier"],
        ["Green Shop", 50, 10000],
      ],
      [
        [c, h, 3, 900, b],
        [k, "Proof", "Guest"],
      ],
      [
        [h, "01", 5],
        [h, "01", 3],
        [pos, "Cancel"],
      ],
      [
        [web, "Cancel"],
        ["West", 500, 100],
      ],
      [
        [t, "T9", "Tea"],
        ["T-1042", "Delay", "Doc"],
        [h, "Retail", 20, 650],
      ],
      [
        [c, "Gold", "Active"],
        [c, "Service", "Callback"],
      ],
      [
        ["Silver", 100, 30],
        ["BONUS", 50, b],
        [c, "REF1", b],
      ],
      [
        ["R18", 2, 10],
        ["LOT-8", "LOT-7", "Operator"],
      ],
      [
        ["Asset", 1000, 100, 10, "Office"],
        ["Demo", 10, a],
        ["AR", "Receivables", "Office"],
      ],
      [
        ["RC-21", 100, "Dispute"],
        [k, 150, "Cash"],
        ["BNK", 975, "RC-21"],
      ],
      [
        [p, 2, 500, 2],
        [p, 900, 5],
        [p, b, "08", "16"],
      ],
      [
        ["R1", "O1,O2", "West", 60, 500],
        ["R1", "O1", "Client", "Image"],
      ],
      [
        [v, 10, 1000, 120],
        [v, a, "Replacement"],
        [v, "A01", "Car"],
      ],
      [
        [u, h, 5],
        [u, 90, "Good"],
        [u, h, b],
      ],
      [
        [h, 10, "Festive"],
        ["Festive", h, 2, 10],
      ],
      [
        ["C-44", "Urgent", "Delay"],
        ["C-44", "S1", "Repair", b],
        [k, 300, "Damage"],
      ],
      [
        [a, b, day(-30)],
        ["Sales", "12", z, "Tea"],
      ],
      [
        [h, 100, 200],
        [h, 40],
        ["Q-4", 4, "Useful"],
      ],
      [
        [d.reg[29][0].id, "C1", b],
        ["admin", 3],
        ["T1", "Done"],
      ],
      [
        [6, "Origin", "Text"],
        ["si-LK", "Asia/Colombo", "ISO"],
        ["Stock", "2", "5", "Safety"],
      ],
    ],
  };
}
