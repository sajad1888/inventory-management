"use client";
import { useEffect, useState } from "react";
import Dialog from "./dialog";
import { match, useMore } from "./list-tools";

function ProductPicker({ items }) {
  const [text, setText] = useState(""), [id, setId] = useState(""), [open, setOpen] = useState(false);
  const found = items.filter((p) => match(text, p.name, p.sku)).slice(0, 8);
  return (<div className="picker">
    <input type="search" placeholder="جستجوی کالا (نام یا کد)" value={text} required autoComplete="off"
      ref={(el) => el?.setCustomValidity(id ? "" : "یک کالا از فهرست انتخاب کنید")}
      onChange={(e) => { setText(e.target.value); setId(""); setOpen(true); }}
      onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} />
    <input type="hidden" name="product_id" value={id} />
    {open && <ul>{found.map((p) => <li key={p.id}>
      <button type="button" onMouseDown={(e) => e.preventDefault()}
        onClick={() => { setId(p.id); setText(p.name); setOpen(false); }}>{p.name}<small>{p.sku}</small></button>
    </li>)}{!found.length && <li>کالایی پیدا نشد</li>}</ul>}
  </div>);
}

export default function Extra({ tab, items, send }) {
  const [contacts, setContacts] = useState([]), [orders, setOrders] = useState([]);
  const [q, setQ] = useState(""), [status, setStatus] = useState(""), [ask, setAsk] = useState(null);
  const load = async () => {
    const [a, b] = await Promise.all(["/api/contacts", "/api/orders"].map((u) => fetch(u).then((r) => r.json())));
    if (Array.isArray(a)) setContacts(a);
    if (Array.isArray(b)) setOrders(b);
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { setQ(""); setStatus(""); }, [tab]);
  const isOrders = tab === "orders";
  const found = isOrders
    ? orders.filter((o) => (!status || String(o.received) === status) && match(q, o.product, o.supplier))
    : contacts.filter((c) => c.type === tab && match(q, c.name, c.phone));
  const [visible, more] = useMore(found, tab + q + status);
  const run = async (...args) => { const ok = await send(...args); await load(); return ok; };
  async function add(e, url, extra) {
    e.preventDefault();
    const form = e.target;
    if (await run(url, "POST", { ...Object.fromEntries(new FormData(form)), ...extra })) form.reset();
  }
  const excel = isOrders ? "/api/orders/excel" : "/api/contacts/excel?type=" + tab;

  return (<section className="card">
    <h2>{isOrders ? "سفارش خرید" : tab === "suppliers" ? "تأمین‌کنندگان" : "مشتریان"}</h2>
    <nav>
      <a className="btn" href={excel}>خروجی اکسل</a>
      <label className="btn">ورود از اکسل<input type="file" accept=".xlsx" hidden onChange={(e) => {
        const f = new FormData(); f.append("file", e.target.files[0]); e.target.value = "";
        run(excel, "POST", f, "فایل وارد شد");
      }} /></label>
      {!isOrders && <button onClick={() => setAsk({ all: true })}>حذف همه</button>}
    </nav>
    {isOrders ? <form key={orders.length} onSubmit={(e) => add(e, "/api/orders")}>
      <select name="supplier_id" required><option value="">تأمین‌کننده</option>
        {contacts.filter((c) => c.type === "suppliers").map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
      <ProductPicker items={items} />
      <input name="qty" type="number" min="1" placeholder="تعداد" required />
      <button>ثبت سفارش</button>
    </form> : <form key={tab} onSubmit={(e) => add(e, "/api/contacts", { type: tab })}>
      <input name="name" placeholder="نام" required />
      <input name="phone" type="tel" placeholder="تلفن" />
      <button>افزودن</button>
    </form>}
    <div className="filters">
      <input type="search" placeholder={isOrders ? "جستجوی کالا یا تأمین‌کننده" : "جستجوی نام یا تلفن"}
        value={q} onChange={(e) => setQ(e.target.value)} />
      {isOrders && <select value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">همه سفارش‌ها</option><option value="false">در انتظار</option><option value="true">دریافت‌شده</option>
      </select>}
    </div>
    <ul>{visible.map((x) => isOrders ? <li key={x.id}>
      <div>{x.product}، {x.qty.toLocaleString("fa-IR")} عدد<small>{x.supplier}</small></div>
      {x.received ? <span className="badge ok">دریافت شد</span>
        : <button onClick={() => run("/api/orders", "PUT", { id: x.id }, "موجودی اضافه شد")}>دریافت شد؟</button>}
    </li> : <li key={x.id}>
      <div>{x.name}<small>{x.phone}</small></div>
      <button onClick={() => setAsk(x)}>حذف</button>
    </li>)}</ul>
    {!found.length && <p>موردی پیدا نشد.</p>}
    {more}
    {ask && <Dialog type={ask.all ? "all" : "delete"} name={ask.all ? "همه‌ی این فهرست" : ask.name}
      onClose={() => setAsk(null)}
      onConfirm={() => run("/api/contacts?" + (ask.all ? "all=" + tab : "id=" + ask.id), "DELETE", null, "حذف شد")} />}
  </section>);
}