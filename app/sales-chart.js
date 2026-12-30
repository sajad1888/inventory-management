"use client";
import { useState } from "react";

const fa = (n) => Math.round(n).toLocaleString("fa-IR");

export default function SalesChart({ cur, prev }) {
  const [pick, setPick] = useState(null);
  const n = cur.length;
  const i = pick !== null && pick < n ? pick : null;
  const top = Math.ceil(Math.max(4, ...cur, ...prev) / 4) * 4;
  const x = (k) => 100 - (k / (n - 1)) * 100;
  const y = (v) => 100 - (Math.max(v, 0) / top) * 100;
  const curve = (a) => a.map((v, k) => {
    if (!k) return `M${x(0)},${y(v)}`;
    const mid = (x(k - 1) + x(k)) / 2;
    return `C${mid},${y(a[k - 1])} ${mid},${y(v)} ${x(k)},${y(v)}`;
  }).join("");
  const date = (k) => {
    const d = new Date();
    d.setDate(d.getDate() - n + 1 + k);
    return d.toLocaleDateString("fa-IR", { month: "short", day: "numeric" });
  };
  function move(e) {
    const r = e.currentTarget.getBoundingClientRect();
    setPick(Math.max(0, Math.min(n - 1, Math.round(((r.right - e.clientX) / r.width) * (n - 1)))));
  }

  return (<section className="card">
    <div className="sc-head">
      <h2>روند فروش</h2>
      <span><i />این دوره</span><span><i className="old" />دوره‌ی قبل</span>
    </div>
    <div className="sc">
      <div className="sc-axis">{[4, 3, 2, 1, 0].map((k) => <small key={k}>{fa((top / 4) * k)}</small>)}</div>
      <div className="sc-plot" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setPick(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="روند فروش">
          <defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--main)" stopOpacity=".35" />
            <stop offset="1" stopColor="var(--main)" stopOpacity="0" />
          </linearGradient></defs>
          <path d={curve(cur) + "L0,100L100,100Z"} fill="url(#fill)" />
          <path d={curve(prev)} className="old" />
          <path d={curve(cur)} className="now" />
        </svg>
        {i !== null && <>
          <span className="sc-line" style={{ left: x(i) + "%" }} />
          <span className="sc-dot" style={{ left: x(i) + "%", top: y(cur[i]) + "%" }} />
          <div className="sc-tip" style={{ left: Math.min(80, Math.max(20, x(i))) + "%" }}>
            <strong>{date(i)}</strong>
            <span>فروش: <b>{fa(cur[i])}</b> عدد</span>
            <small>دوره‌ی قبل: {fa(prev[i])} عدد</small>
          </div>
        </>}
      </div>
    </div>
    <div className="sc-dates">{[0, 0.5, 1].map((p) => <small key={p}>{date(Math.round(p * (n - 1)))}</small>)}</div>
  </section>);
}