"use client";
import { useState } from "react";
import Analytics from "./analytics";

const fa = (n) => Number(n).toLocaleString("fa-IR");
const sum = (list, f) => list.reduce((t, x) => t + f(x), 0);
const compact = (n) =>
  new Intl.NumberFormat("fa-IR", { notation: "compact" }).format(n);

function Rank({ title, rows, empty }) {
  const max = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <section className="card">
      <h2>{title}</h2>
      {rows.map(([name, v]) => (
        <div className="db-rank" key={name}>
          <div>
            <span title={name}>{name}</span>
            <b>{compact(v)}</b>
          </div>
          <i style={{ width: (v / max) * 100 + "%" }} />
        </div>
      ))}
      {!rows.length && <p>{empty}</p>}
    </section>
  );
}

export default function Dashboard({ items, moves }) {
  const [range, setRange] = useState(7),
    [pick, setPick] = useState(null);
  const days = [...Array(range)].map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - range + 1 + i);
    const list = moves.filter(
      (m) => new Date(m.at).toDateString() === d.toDateString(),
    );
    return {
      d,
      list,
      in: sum(list, (m) => Math.max(m.change, 0)),
      out: sum(list, (m) => Math.max(-m.change, 0)),
    };
  });
  const max = Math.max(4, ...days.flatMap((x) => [x.in, x.out]));
  const top = Math.ceil(max / 4) * 4;
  const totalIn = sum(days, (x) => x.in),
    totalOut = sum(days, (x) => x.out);
  const day = days[pick ?? range - 1] || days[range - 1];

  const out = items.filter((p) => p.qty === 0).length;
  const low = items.filter((p) => p.qty > 0 && p.qty <= p.min).length;
  const ok = items.length - out - low;
  const pct = (n) => (items.length ? (n / items.length) * 100 : 0);
  const parts = [
    ["موجود", ok, "#4caf7d"],
    ["رو به اتمام", low, "#f0a04b"],
    ["تمام‌شده", out, "#e5605c"],
  ];

  const sold = {};
  days.forEach((x) =>
    x.list.forEach((m) => {
      if (m.change < 0) sold[m.name] = (sold[m.name] || 0) - m.change;
    }),
  );
  const value = {};
  items.forEach((p) => {
    const c = p.category || "بدون دسته";
    value[c] = (value[c] || 0) + p.qty * (p.buy || 0) * 10;
  });
  const best = (o) =>
    Object.entries(o)
      .filter((e) => e[1] > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

  return (
    <div className="db">
      <Analytics moves={moves} />
      <section className="card db-wide">
        <div className="db-head">
          <h2>ورود و خروج کالا</h2>
          <div>
            {[7, 14, 30].map((n) => (
              <button
                type="button"
                key={n}
                className={range === n ? "primary" : ""}
                onClick={() => {
                  setRange(n);
                  setPick(null);
                }}
              >
                {fa(n)} روز
              </button>
            ))}
          </div>
        </div>
        <div className="db-totals">
          <span>
            <i style={{ background: "var(--main)" }} />
            ورود<b>{fa(totalIn)}</b>
          </span>
          <span>
            <i style={{ background: "#f0a04b" }} />
            خروج<b>{fa(totalOut)}</b>
          </span>
          <span>
            خالص
            <b dir="ltr">
              {totalIn > totalOut ? "+" : ""}
              {fa(totalIn - totalOut)}
            </b>
          </span>
        </div>
        <div className="db-chart">
          <div className="db-axis">
            {[4, 3, 2, 1, 0].map((k) => (
              <small key={k}>{compact((top / 4) * k)}</small>
            ))}
          </div>
          <div className="db-bars">
            {days.map((x, i) => (
              <button
                type="button"
                key={i}
                className={x === day ? "on" : ""}
                onClick={() => setPick(i)}
                onMouseEnter={() => setPick(i)}
                aria-label={`${x.d.toLocaleDateString("fa-IR")}، ورود ${x.in}، خروج ${x.out}`}
              >
                <i style={{ height: (x.in / top) * 100 + "%" }} />
                <i
                  className="o"
                  style={{ height: (x.out / top) * 100 + "%" }}
                />
                {(range < 30 || i % 5 === 4) && (
                  <small>
                    {x.d.toLocaleDateString(
                      "fa-IR",
                      range === 7 ? { weekday: "short" } : { day: "numeric" },
                    )}
                  </small>
                )}
              </button>
            ))}
          </div>
        </div>
        <div className="db-detail">
          <strong>
            {day.d.toLocaleDateString("fa-IR", { weekday: "long" })}،{" "}
            {day.d.toLocaleDateString("fa-IR", {
              month: "long",
              day: "numeric",
            })}
          </strong>
          <div>
            <span className="in">
              ورود:<b>{fa(day.in)}</b>عدد
            </span>
            <span className="out">
              خروج:<b>{fa(day.out)}</b>عدد
            </span>
          </div>
        </div>
      </section>

      <section className="card">
        <h2>وضعیت موجودی</h2>
        <div
          className="db-donut"
          style={{
            background: items.length
              ? `conic-gradient(#4caf7d 0 ${pct(ok)}%, #f0a04b 0 ${pct(ok + low)}%, #e5605c 0)`
              : "var(--line)",
          }}
        >
          <div>
            <b>{fa(items.length)}</b>
            <small>کالا</small>
          </div>
        </div>
        {parts.map(([name, n, color]) => (
          <div className="db-legend" key={name}>
            <i style={{ background: color }} />
            <span>{name}</span>
            <b>{fa(n)}</b>
            <small>{fa(Math.round(pct(n)))}٪</small>
          </div>
        ))}
      </section>

      <Rank
        title={`پرخروج‌ترین‌ها در ${fa(range)} روز`}
        rows={best(sold)}
        empty="خروجی ثبت نشده است."
      />
      <Rank
        title="ارزش موجودی هر دسته (ریال)"
        rows={best(value)}
        empty="موجودی یا قیمت خرید ثبت نشده است."
      />
    </div>
  );
}
