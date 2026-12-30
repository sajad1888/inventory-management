"use client";
import { useState } from "react";
import { match, useMore } from "./list-tools";

export default function History({ moves }) {
  const [q, setQ] = useState(""), [type, setType] = useState("");
  const found = moves.filter((m) => (!type || (type === "in" ? m.change > 0 : m.change < 0)) &&
    match(q, m.name, m.note, m.by_user, new Date(m.at).toLocaleDateString("fa-IR")));
  const [visible, more] = useMore(found, q + type);
  return (<section className="card">
    <div className="filters">
      <input type="search" placeholder="نام کالا، توضیح یا تاریخ" value={q} onChange={(e) => setQ(e.target.value)} />
      <select value={type} onChange={(e) => setType(e.target.value)}>
        <option value="">ورود و خروج</option><option value="in">فقط ورود</option><option value="out">فقط خروج</option>
      </select>
    </div>
    <ul className="history">{visible.map((m) => <li key={m.id}>
      <strong>{m.name}</strong><bdi dir="ltr">{m.change > 0 ? "+" : ""}{m.change.toLocaleString("fa-IR")}</bdi>
      <small>{m.note}، {new Date(m.at).toLocaleString("fa-IR")}</small>
    </li>)}</ul>
    {!found.length && <p>موردی پیدا نشد.</p>}
    {more}
  </section>);
}