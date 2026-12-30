import React, { useState } from "react";
import { Grid } from "./ui.jsx";
import { operations, extra } from "./operations.js";
import { check } from "./engine.js";
export function Tools({ db, area, m, run, reviewer }) {
  const [op, pick] = useState(0),
    [title, spec] = operations[m - 1][op].split("|"),
    fields = spec.split(",");
  const history = (db.events || []).filter(
    (x) => x.branch === area && x.m === m,
  );
  return (
    <section>
      <h2>Operations · {area}</h2>
      <div className="row">
        {operations[m - 1].map((x, i) => (
          <button
            key={x}
            className={i === op ? "dark" : ""}
            onClick={() => pick(i)}
          >
            {x.split("|")[0]}
          </button>
        ))}
      </div>
      <p>
        Use {catalog[m - 1][11]} for these operations. Use exact register
        references for linked records.
      </p>
      <form
        key={op}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget),
            values = fields.map((k, i) =>
              k.endsWith("#") ? +f.get("f" + i) : f.get("f" + i).trim(),
            );
          if (
            run((d) => {
              check(
                reviewer && values.every((x) => x !== ""),
                "Complete all fields",
              );
              return extra(d, m, area, title, values);
            }, String)
          )
            e.currentTarget.reset();
        }}
      >
        <div className="fields">
          {fields.map((k, i) => {
            const [name, opts] = k.split("="),
              type = k.endsWith("#")
                ? "number"
                : k.endsWith("date")
                  ? "date"
                  : "text";
            return (
              <label key={i}>
                {name.replace(" #", "")}
                {opts ? (
                  <select name={"f" + i}>
                    {opts.split("/").map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    required
                    min={type === "number" ? 0 : undefined}
                    step={type === "number" ? "any" : undefined}
                    type={type}
                    name={"f" + i}
                  />
                )}
              </label>
            );
          })}
        </div>
        <button className="gold" disabled={!reviewer}>
          Run {title.toLowerCase()}
        </button>
      </form>
      <Grid
        tools
        allow={reviewer}
        name={title}
        heads={["Date", "Operation", "Inputs", "Result"]}
        rows={history.map((x) => [
          x.date,
          x.title,
          x.values.join(" · "),
          x.result,
        ])}
      />
    </section>
  );
}
