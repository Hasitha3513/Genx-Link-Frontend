import React, { useState } from "react";
import { Download, Printer, Search, ChevronsUpDown } from "lucide-react";
export function download(name, headers, rows) {
  const encode = (v) => {
    const s = String(v ?? "");
    return (
      '"' +
      (/^[=+@\-\t\r]/.test(s) && isNaN(Number(s)) ? "'" : "") +
      s.replaceAll('"', '""') +
      '"'
    );
  };
  const a = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob(
      [
        "\uFEFF" +
          [headers, ...rows]
            .map((row) => row.map(encode).join(","))
            .join("\r\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    ),
  );
  a.href = url;
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
export function Grid({
  heads,
  rows,
  tools = false,
  name = "Export",
  allow = true,
  open = undefined,
  onExport = undefined,
}) {
  const [q, search] = useState(""),
    [sort, order] = useState(-1),
    [direction, reverse] = useState(1),
    [page, goto] = useState(0),
    [col, pick] = useState(-1),
    [value, set] = useState("");
  const ids = rows
    .map((_, i) => i)
    .filter(
      (i) =>
        rows[i]
          .filter((x) => typeof x !== "object")
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (col < 0 || !value || String(rows[i][col]) === value),
    );
  if (sort >= 0)
    ids.sort(
      (x, y) =>
        String(rows[x][sort]).localeCompare(String(rows[y][sort]), undefined, {
          numeric: true,
        }) * direction,
    );
  const visible = heads
    .map((_, i) => i)
    .filter(
      (i) =>
        ![
          "Actions",
          "Receipt",
          "Review",
          "Details",
          "Session",
          "Subscription",
        ].includes(heads[i]) && !rows.some((r) => React.isValidElement(r[i])),
    );
  const last = Math.max(0, Math.ceil(ids.length / 10) - 1),
    p = Math.min(page, last);
  return (
    <>
      {tools && (
        <div className="row toolbar">
          <input
            type="search"
            aria-label={"Search " + name}
            placeholder="Search records"
            value={q}
            onChange={(e) => {
              search(e.target.value);
              goto(0);
            }}
          />
          <select
            aria-label="Filter by column"
            value={col}
            onChange={(e) => {
              pick(+e.target.value);
              set("");
              goto(0);
            }}
          >
            <option value={-1}>All fields</option>
            {visible.map((i) => (
              <option key={i} value={i}>
                {heads[i]}
              </option>
            ))}
          </select>
          {col >= 0 && (
            <select
              aria-label="Filter value"
              value={value}
              onChange={(e) => {
                set(e.target.value);
                goto(0);
              }}
            >
              <option value="">All values</option>
              {[...new Set(rows.map((r) => String(r[col])))].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          )}
          {allow && (
            <button
              onClick={() => {
                if (onExport && !onExport()) return;
                download(
                  name,
                  visible.map((i) => heads[i]),
                  ids.map((j) => visible.map((i) => rows[j][i])),
                );
              }}
            >
              <Download />
              CSV
            </button>
          )}
        </div>
      )}
      <div className="scroll" tabIndex={0}>
        <table>
          <thead>
            <tr>
              {heads.map((h, i) => (
                <th key={i}>
                  {tools && visible.includes(i) ? (
                    <button
                      onClick={() => {
                        reverse(sort === i ? -direction : 1);
                        order(i);
                      }}
                    >
                      {h}
                      {sort === i ? (
                        direction > 0 ? (
                          " ↑"
                        ) : (
                          " ↓"
                        )
                      ) : (
                        <ChevronsUpDown />
                      )}
                    </button>
                  ) : (
                    h
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(tools ? ids.slice(p * 10, p * 10 + 10) : ids).map((i) => (
              <tr key={i}>
                {rows[i].map((v, j) => (
                  <td key={j}>
                    {j === 0 && open ? (
                      <button className="plain" onClick={() => open(i)}>
                        {v}
                      </button>
                    ) : typeof v === "string" &&
                      /^(Active|Open|Approved|Published|Available|Submitted|Hold|Closed|Draft|Returned|Pending|Completed|Revoked|Cancelled|Low|In stock)$/.test(
                        v,
                      ) ? (
                      <span className={"pill " + v}>{v}</span>
                    ) : (
                      v
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!ids.length && <p>No matching records</p>}
      </div>
      {tools && (
        <div className="row spread pager">
          <small>{ids.length} records</small>
          {last > 0 && (
            <div className="row">
              <button disabled={!p} onClick={() => goto(p - 1)}>
                Previous
              </button>
              {p + 1} / {last + 1}
              <button disabled={p === last} onClick={() => goto(p + 1)}>
                Next
              </button>
            </div>
          )}
        </div>
      )}
    </>
  );
}
