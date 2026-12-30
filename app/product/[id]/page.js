"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import ProductImage from "../../product-image";

const fa = (n) => Number(n || 0).toLocaleString("fa-IR");
const day = (d) => new Date(d).toLocaleDateString("fa-IR");
const brands = {
  NZ: "نزاز",
  KST: "کی اس تی",
  KT: "KT",
  MH: "مهان تاب",
  AL: "آلوین",
  DK: "دیاکو",
};

export default function Product() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  useEffect(() => {
    fetch("/api/products/" + id)
      .then((r) => r.json())
      .then(setD)
      .catch(() => setD({ error: "دریافت اطلاعات ناموفق بود" }));
  }, [id]);
  if (!d) return <main>در حال بارگذاری…</main>;
  if (d.error) return <main>{d.error}</main>;
  const p = d.product;
  const sum = (s) => d.moves.reduce((t, m) => t + Math.max(s * m.change, 0), 0);
  const info = [
    ["کد", p.sku],
    ["برند", brands[p.sku.split("-")[0]] || "نامشخص"],
    ["نوع", p.category],
    ["محل", p.location],
    ["موجودی", fa(p.qty)],
    ["حداقل", fa(p.min)],
    ...(p.buy === undefined ? [] : [["قیمت خرید (ریال)", fa(p.buy * 10)]]),
    ["قیمت فروش (ریال)", fa(p.sell * 10)],
    ["کل ورود", fa(sum(1))],
    ["کل خروج", fa(sum(-1))],
  ];
  const box = (title, rows) => (
    <section className="card">
      <h2>{title}</h2>
      {rows.length ? <ul>{rows}</ul> : <p>موردی ثبت نشده است.</p>}
    </section>
  );
  return (
    <main>
      <a className="btn" href="/products">
        بازگشت
      </a>
      <h1>{p.name}</h1>
      <ProductImage sku={p.sku} alt={p.name} large />
      <section className="card">
        <table>
          <tbody>
            {info.map(([k, v]) => (
              <tr key={k}>
                <th>{k}</th>
                <td>{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {box(
        "ورود و خروج",
        d.moves.map((m) => (
          <li key={m.id}>
            <bdi dir="ltr">
              {m.change > 0 ? "+" : ""}
              {fa(m.change)}
            </bdi>
            <span>
              {m.note}، {day(m.at)}
            </span>
          </li>
        )),
      )}
      {box(
        "فاکتورها",
        d.invoices.map((i) => (
          <li key={i.id}>
            <span>
              فاکتور {fa(i.id)}
              {i.void && " (باطل)"}، {i.buyer.name}
            </span>
            <span>
              {fa(i.items.find((x) => x.id === p.id)?.qty)} عدد، {day(i.at)}
            </span>
          </li>
        )),
      )}
      {box(
        "سفارش‌های خرید",
        d.orders.map((o) => (
          <li key={o.id}>
            <span>
              {o.supplier}، {fa(o.qty)} عدد
            </span>
            <span>{o.received ? "دریافت شد" : "در انتظار"}</span>
          </li>
        )),
      )}
    </main>
  );
}
