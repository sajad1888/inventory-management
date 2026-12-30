"use client";
import { useState } from "react";

const clean = (v) => String(v ?? "")
  .replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15)
  .replace(/\D/g, "").slice(0, 13);
const format = (v) => (v === "" ? "" : Number(v).toLocaleString("fa-IR"));

function readable(v) {
  let n = Number(v);
  const parts = [];
  for (const [size, name] of [[1e9, "میلیارد"], [1e6, "میلیون"], [1e3, "هزار"], [1, ""]]) {
    const q = Math.floor(n / size);
    if (q) parts.push(`${q.toLocaleString("fa-IR")} ${name}`.trim());
    n %= size;
  }
  return parts.length ? parts.join(" و ") + " تومان" : "";
}

export default function PriceInput({ name, defaultValue }) {
  const [value, setValue] = useState(Number(defaultValue) ? String(defaultValue * 10) : "");
  const toman = value === "" ? "" : Math.floor(Number(value) / 10);
  return (<>
    <input className="price" inputMode="numeric" autoComplete="off" placeholder="۰"
      value={format(value)} onChange={(e) => setValue(clean(e.target.value))} />
    <input type="hidden" name={name} value={toman} />
    <small className="hint">{readable(toman)}</small>
  </>);
}