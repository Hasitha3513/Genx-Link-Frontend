import React, { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  Search,
  SlidersHorizontal,
  PanelLeft,
  ChevronDown,
  X,
} from "lucide-react";
import { useUI, prefs, useText } from "./preferences";
import { log, local, day, money } from "../../engine.js";
import { Invoice } from "../../commerce.jsx";
export function Controls({
  db,
  root,
  actor,
  manager,
  can,
  go,
  run,
  scope,
  links,
  settings,
  apply,
}: any) {
  const { dialog, show, fold } = useUI(),
    [q, query] = useState(""),
    t = useText();
  const key = [db.key, root.user, "view"];
  const client = useQueryClient();
  const saved = useQuery({
    queryKey: key,
    queryFn: async () =>
      typeof indexedDB === "undefined"
        ? null
        : (await prefs(db.key))
            .get("preferences", root.user)
            .then((x) => x || null),
    retry: false,
    staleTime: Infinity,
  });
  useEffect(() => {
    apply(saved.data || {});
  }, [db.key, root.user, saved.data]);
  function save(value: any) {
    apply(value);
    client.setQueryData(key, value);
    if (typeof indexedDB !== "undefined")
      prefs(db.key)
        .then((x) => x.put("preferences", value, root.user))
        .catch(() => show("Storage unavailable"));
  }
  const notices = [
    ...local(db.items, scope)
      .filter((x: any) => can(x.i + 1) && x.status === "Submitted")
      .map((x: any) => [x.title + " · " + x.id, x.i]),
    ...(can(7)
      ? local(db.reg[7], scope)
          .filter((x: any) => x.v[5] < 10)
          .map((x: any) => [x.v[0] + " · " + x.v[5] + " left", 6])
      : []),
    ...(can(23)
      ? local(db.reg[23], scope)
          .filter((x: any) => x.v[3] < day(30) || x.v[4] < day(30))
          .map((x: any) => [x.v[0] + " · Renewal due", 22])
      : []),
  ];
  const list = [
    ...links.map(([k]: any) => [k, k]),
    ...catalog.flatMap((x, i) => (can(i + 1) ? [[x[0], i]] : [])),
    ...(can(6)
      ? local(db.reg[6], scope).map((p: any) => [p.v[1] + " · " + p.v[0], 5])
      : []),
  ];
  const hits = list.filter(([name]) =>
    name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  useEffect(() => {
    const listen = (e: KeyboardEvent) => {
      if (e.key === "Escape") show("");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show("Search");
      }
      if (e.altKey && ["m", "p", "n"].includes(e.key)) {
        e.preventDefault();
        if (e.key === "n") show("Notifications");
        else if (e.key === "m" || can(13)) {
          show("");
          go(e.key === "m" ? "Modules" : "Point of sale");
        }
      }
    };
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [can]);
  const [preview, configure] = useState<any>(null);
  return (
    <>
      <button
        className="compact fold"
        aria-label="Collapse navigation"
        onClick={fold}
      >
        <PanelLeft />
      </button>
      {(
        [
          ["Search", Search],
          ["Notifications", Bell],
          ["Preferences", SlidersHorizontal],
        ] as const
      ).map(([key, I]) => (
        <button
          className="compact"
          aria-label={key}
          key={key}
          title={t(key)}
          onClick={() => {
            query("");
            show(key);
          }}
        >
          <I />
          {key === "Notifications" && notices.length > 0 && (
            <span className="counter">{notices.length}</span>
          )}
        </button>
      ))}
      {dialog && (
        <div
          className="veil"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <section
            className="drawer"
            role="dialog"
            aria-modal="true"
            aria-label={dialog}
          >
            <div className="row spread">
              <h2>{t(dialog)}</h2>
              <button aria-label="Close panel" onClick={() => show("")}>
                <X />
              </button>
            </div>
            {dialog === "Search" && (
              <>
                <input
                  autoFocus
                  className="wide"
                  value={q}
                  onChange={(e) => query(e.target.value)}
                  placeholder="Search pages, products or SKU"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && hits.length) {
                      show("");
                      go(hits[0][1]);
                    }
                  }}
                />
                <p>
                  Ctrl K · Search &emsp; Alt M · Modules &emsp; Alt P · POS
                  &emsp; Alt N · Alerts
                </p>
              </>
            )}
            {["Notifications", "Search"].includes(dialog) && (
              <div className="result-list">
                {(dialog === "Search" ? hits : notices).map(
                  ([label, id]: any, i: number) => (
                    <button
                      key={i}
                      onClick={() => {
                        show("");
                        go(id);
                      }}
                    >
                      {t(label)} <span>↗</span>
                    </button>
                  ),
                )}
                {!(dialog === "Search" ? hits : notices).length && (
                  <p>No entries</p>
                )}
              </div>
            )}
            {dialog === "Preferences" && (
              <>
                <h3>Workspace display</h3>
                <div className="fields">
                  <label>
                    Language
                    <select
                      value={settings.lang || "en"}
                      onChange={(e) =>
                        save({ ...settings, lang: e.target.value })
                      }
                    >
                      <option value="en">English</option>
                      <option value="si">සිංහල</option>
                      <option value="ta">தமிழ்</option>
                    </select>
                  </label>
                  <label>
                    Appearance
                    <select
                      value={settings.theme || "light"}
                      onChange={(e) =>
                        save({ ...settings, theme: e.target.value })
                      }
                    >
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                    </select>
                  </label>
                </div>
                <p>
                  Navigation and dashboard labels follow your language.
                  Transaction fields use English.
                </p>
                {manager && (
                  <>
                    <h3>Dashboard widgets</h3>
                    {["Summary", "Charts", "Inventory"].map((k) => (
                      <label className="chip" key={k}>
                        <input
                          type="checkbox"
                          checked={settings[k] !== false}
                          onChange={(e) =>
                            save({ ...settings, [k]: e.target.checked })
                          }
                        />
                        {k}
                      </label>
                    ))}
                    <h3>Brand & invoice designer</h3>
                    <form
                      onChange={(e) =>
                        configure({
                          ...db.profile,
                          ...Object.fromEntries(new FormData(e.currentTarget)),
                        })
                      }
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fields = Object.fromEntries(
                          new FormData(e.currentTarget),
                        );
                        if (
                          run((d: any) => {
                            Object.assign(d.profile, fields);
                            log(d, actor.v[0], "Invoice design changed", d.key);
                          }, "Brand and invoice saved")
                        )
                          show("");
                      }}
                    >
                      <div className="fields">
                        <label>
                          Trading name
                          <input
                            name="brand"
                            required
                            maxLength={45}
                            defaultValue={db.profile.brand || db.name}
                          />
                        </label>
                        <label>
                          Accent
                          <input
                            type="color"
                            name="accent"
                            defaultValue={db.profile.accent || "#08796e"}
                          />
                        </label>
                        <label>
                          Logo initials
                          <input
                            name="mark"
                            maxLength={3}
                            defaultValue={db.profile.mark || "G"}
                          />
                        </label>
                        <label>
                          Layout
                          <select
                            name="layout"
                            defaultValue={db.profile.layout}
                          >
                            <option>Classic</option>
                            <option>Compact</option>
                            <option>Thermal</option>
                          </select>
                        </label>
                        <label>
                          Footer
                          <input
                            name="footer"
                            maxLength={150}
                            defaultValue={db.profile.footer || "Thank you"}
                          />
                        </label>
                      </div>
                      <button className="gold">Save design</button>
                    </form>
                    <div className="preview">
                      <Invoice
                        db={{ ...db, profile: preview || db.profile }}
                        sale={{
                          id: "SAMPLE",
                          lines: [{ name: "Sample item", price: 250, q: 2 }],
                          total: 500,
                          branch: scope,
                          date: day(),
                          method: "Cash",
                          client: "Sample",
                        }}
                        close={() => show("")}
                      />
                    </div>
                  </>
                )}
              </>
            )}
            {dialog === "Storage unavailable" && (
              <p>Preferences apply to this session only.</p>
            )}
          </section>
        </div>
      )}
    </>
  );
}
export function Folders({ can, go }: any) {
  return (
    <div className="folders">
      {[
        "Foundation",
        "Stock & supply",
        "Sales & trade",
        "Customer & finance",
        "Operations",
        "Governance",
      ].map((name, j) => {
        const ids = catalog
          .map((x, i) => i)
          .filter((i) => Math.floor(i / 5) === j && can(i + 1));
        return ids.length ? (
          <details key={name}>
            <summary>
              {name}
              <ChevronDown />
            </summary>
            {ids.map((i) => (
              <button key={i} onClick={() => go(i)}>
                M{String(i + 1).padStart(2, "0")} ·{" "}
                {catalog[i][0].replace(" Management", "")}
              </button>
            ))}
          </details>
        ) : null;
      })}
    </div>
  );
}
