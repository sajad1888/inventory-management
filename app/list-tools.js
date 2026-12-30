"use client";
import { useEffect, useState } from "react";

const norm = (s) => String(s ?? "").replace(/[يى]/g, "ی").replace(/ك/g, "ک")
  .replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15).replace(/\u200c/g, " ").toLowerCase();

export function match(q, ...fields) {
  const text = norm(fields.join(" "));
  return norm(q).split(/\s+/).every((w) => text.includes(w));
}

export function useMore(list, resetKey) {
  const [limit, setLimit] = useState(10);
  useEffect(() => setLimit(10), [resetKey]);
  const buttons = list.length > 10 && (
    <div className="more">
      {list.length > limit && <button type="button" onClick={() => setLimit(limit + 10)}>
        دیدن بیشتر ({(list.length - limit).toLocaleString("fa-IR")})</button>}
      {limit > 10 && <button type="button" onClick={() => setLimit(10)}>دیدن کمتر</button>}
    </div>
  );
  return [list.slice(0, limit), buttons];
}