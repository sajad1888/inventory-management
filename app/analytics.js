"use client";
import { useEffect, useState } from "react";
import SalesChart from "./sales-chart";

const fa = (n) => Math.round(n).toLocaleString("fa-IR");
function sample(days) {
  const daily = [...Array(days * 2)].map((_, ago) => {
    const qty = Math.max(
      1,
      Math.round(
        18 +
          9 * Math.sin(ago * 0.7) +
          7 * Math.sin(ago * 2.3) +
          (ago % 9 === 4 ? 16 : 0) -
          (ago % 11 === 6 ? 12 : 0) +
          (ago < days ? 4 : 0),
      ),
    );
    return { ago, qty, amount: qty * 1900000, profit: qty * 340000 };
  });
  return {
    days,
    money: true,
    daily,
    reorder: [
      { id: 1, name: "سماور برنجی (نمونه)", qty: 6, rate: 1.5 },
      { id: 2, name: "سینی گل رز (نمونه)", qty: 40, rate: 2 },
    ],
    dead: [
      { id: 3, name: "قابلمه گرانیت ۴۰ (نمونه)", qty: 7, value: 31000000 },
    ],
  };
}

export default function Analytics({ moves }) {
  const [days, setDays] = useState(30),
    [real, setData] = useState(null),
    [pick, setPick] = useState(null);
  const [demo, setDemo] = useState(false);
  const data = demo ? sample(days) : real;
  useEffect(() => {
    let live = true;
    fetch("/api/analytics?days=" + days)
      .then((r) => r.json())
      .then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [days, moves[0]?.id]);
  if (!data) return <section className="card db-wide">در حال محاسبه…</section>;
  if (data.error)
    return <section className="card db-wide">{data.error}</section>;

  const n = data.days;
  const series = (key, from) =>
    [...Array(n)].map(
      (_, i) => data.daily.find((d) => d.ago === from + n - 1 - i)?.[key] || 0,
    );
  const total = (a) => a.reduce((x, y) => x + y, 0);
  const cur = series("qty", 0),
    prev = series("qty", n);
  const max = Math.max(1, ...cur, ...prev);
  const path = (a) =>
    a
      .map(
        (v, i) =>
          `${i ? "L" : "M"}${600 - (i * 600) / (n - 1)},${190 - (Math.max(v, 0) / max) * 180}`,
      )
      .join("");

  function kpi(title, key, scale = 1) {
    const a = total(series(key, 0)),
      b = total(series(key, n));
    const p = b > 0 ? ((a - b) / b) * 100 : null;
    return (
      <div className="card">
        {title}
        <b>{fa(a * scale)}</b>
        <small className={p === null ? "" : p >= 0 ? "up" : "down"}>
          {p === null
            ? "دوره‌ی قبل داده ندارد"
            : `${p >= 0 ? "▲" : "▼"} ${fa(Math.abs(p))}٪ نسبت به دوره‌ی قبل`}
        </small>
      </div>
    );
  }
  function move(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setPick(
      Math.max(
        0,
        Math.min(
          n - 1,
          Math.round(((r.right - e.clientX) / r.width) * (n - 1)),
        ),
      ),
    );
  }
  const date = new Date();
  if (pick !== null) date.setDate(date.getDate() - n + 1 + pick);

  return (
    <div className="an db-wide">
      <div>
        {process.env.NODE_ENV !== "production" && (
          <button
            type="button"
            className={demo ? "primary" : ""}
            onClick={() => setDemo(!demo)}
          >
            {demo ? "برگشت به داده‌ی واقعی" : "نمایش با داده‌ی نمونه"}
          </button>
        )}
        {[7, 14, 30].map((k) => (
          <button
            type="button"
            key={k}
            className={days === k ? "primary" : ""}
            onClick={() => {
              setDays(k);
              setPick(null);
            }}
          >
            {fa(k)} روز
          </button>
        ))}
      </div>
      <div className="an-kpis">
        {kpi("تعداد فروش", "qty")}
        {data.money && kpi("مبلغ فروش (ریال)", "amount", 10)}
        {data.money && kpi("سود تقریبی (ریال)", "profit", 10)}
      </div>
      <SalesChart cur={cur} prev={prev} />
      <section className="card">
        <h2>چه چیزی سفارش دهم؟</h2>
        {data.reorder.map((p) => (
          <a className="an-row" key={p.id} href={"/product/" + p.id}>
            <span>
              {p.name}
              <small>موجودی {fa(p.qty)}</small>
            </span>
            <b className={p.qty / p.rate < 7 ? "down" : ""}>
              {p.qty ? `${fa(p.qty / p.rate)} روز مانده` : "تمام شده"}
            </b>
          </a>
        ))}
        {!data.reorder.length && <p>فعلاً کالای پرفروشی رو به اتمام نیست.</p>}
      </section>
      {data.money && (
        <section className="card">
          <h2>سرمایه‌ی خوابیده (بدون فروش در ۶۰ روز)</h2>
          {data.dead.map((p) => (
            <a className="an-row" key={p.id} href={"/product/" + p.id}>
              <span>
                {p.name}
                <small>{fa(p.qty)} عدد</small>
              </span>
              <b>{fa(p.value * 10)} ریال</b>
            </a>
          ))}
          {!data.dead.length && <p>موردی نیست.</p>}
        </section>
      )}
    </div>
  );
}
