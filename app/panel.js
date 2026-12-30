"use client";
import { usePathname, useRouter } from "next/navigation";
import Extra from "./extra";
import PriceInput from "./price-input";
import ProductImage from "./product-image";
import HistoryList from "./history";
import { useMore, match } from "./list-tools";
import Dialog from "./dialog";
import { Truck, Users, ClipboardList } from "lucide-react";
import { Menu } from "lucide-react";
import { ImagePlus } from "lucide-react";
import { useEffect, useState } from "react";
import {
  Sun,
  Moon,
  LayoutDashboard,
  Package,
  History,
  LogOut,
} from "lucide-react";
import Dashboard from "./dashboard";
const fa = (n) => Number(n).toLocaleString("fa-IR");
const fields = {
  sku: "کد کالا",
  name: "نام کالا",
  category: "دسته (بلور، سماور…)",
  location: "محل در انبار",
  buy: "قیمت خرید (ریال)",
  sell: "قیمت فروش (ریال)",
  qty: "موجودی اولیه",
  min: "حداقل موجودی",
};

const paths = { dash: "/", items: "/products", moves: "/history",
  suppliers: "/suppliers", customers: "/customers", orders: "/orders" };

export default function Panel() {
  const router = useRouter(), pathname = usePathname();
  const tab = Object.keys(paths).find((k) => paths[k] === pathname) || "dash";
  const setTab = (id) => router.push(paths[id]);
  const [items, setItems] = useState([]),
    [moves, setMoves] = useState([]);
  const [q, setQ] = useState(""),
    [cat, setCat] = useState(""),
    [low, setLow] = useState(false);
  const [edit, setEdit] = useState(null),
    [msg, setMsg] = useState("");

  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState("az");
  const [ver, setVer] = useState(0);
  const [ask, setAsk] = useState(null);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => {
      setMsg("");
    }, 3000);
    return () => clearTimeout(t);
  }, [msg]);
  async function load() {
    const res = await Promise.all(
      ["/api/products", "/api/stock"].map((u) => fetch(u)),
    );
    if (res.some((r) => r.status === 401)) return location.assign("/login");
    const [a, b] = await Promise.all(res.map((r) => r.json()));
    const bad = [a, b].find((x) => !Array.isArray(x));
    if (bad) return setMsg(bad.error || "خطا در دریافت اطلاعات");
    setItems(a);
    setMoves(b);
  }
  useEffect(() => {
    load().catch(() => setMsg("ارتباط با سرور برقرار نشد"));
    if (process.env.NODE_ENV === "production")
      navigator.serviceWorker?.register("/sw.js");
  }, []);

  async function send(url, method, body, ok = "ذخیره شد") {
    try {
      setMsg("");
      const form = body instanceof FormData;
      const r = await fetch(url, {
        method,
        body: form ? body : body && JSON.stringify(body),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setMsg(ok);
      await load();
      return true;
    } catch (e) {
      setMsg(e.message);
      return false;
    }
  }
  async function shrink(file) {
    const img = await createImageBitmap(file);
    const k = Math.min(1, 800 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = img.width * k;
    c.height = img.height * k;
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return new Promise((done) => c.toBlob(done, "image/jpeg", 0.85));
  }
  async function submit(e) {
    e.preventDefault();
    const { image, ...d } = Object.fromEntries(new FormData(e.target));
    if (
      !(await send("/api/products", edit.id ? "PUT" : "POST", {
        ...d,
        id: edit.id,
      }))
    )
      return;
    setEdit(null);
    if (!image?.size) return;
    try {
      const f = new FormData();
      f.append("sku", d.sku);
      f.append("file", await shrink(image), "photo.jpg");
      if (await send("/api/image", "POST", f, "کالا و عکس ذخیره شد"))
        setVer(Date.now());
    } catch {
      setMsg("کالا ذخیره شد، ولی این عکس قابل خواندن نیست");
    }
  }
  function stock(p, sign) {
    setAsk({ p, type: sign > 0 ? "in" : "out" });
  }
  function confirmAsk(n, reason) {
    const { p, type } = ask;
    if (type === "all")
      return send(
        "/api/products?all=1",
        "DELETE",
        null,
        "همه‌ی کالاها حذف شدند",
      );
    if (type === "delete")
      return send("/api/products?id=" + p.id, "DELETE", null, "حذف شد");
    send(
      "/api/stock",
      "POST",
      {
        id: p.id,
        change: type === "in" ? n : -n,
        note: type === "in" ? "ورود" : reason,
      },
      "موجودی به‌روز شد",
    );
  }
  function theme() {
    const t =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = localStorage.theme = t;
  }
  const isLow = (p) => p.qty > 0 && p.qty <= p.min;
  const shown = items.filter(
    (p) =>
      match(q, p.name, p.sku, p.location) &&
      (!cat || p.category === cat) &&
      (!low || isLow(p)),
  );
  //
  shown.sort((a, b) => {
    if (sort === "new") return b.id - a.id;
    const result = a.name.localeCompare(b.name, "fa", { numeric: true });
    return sort === "az" ? result : -result;
  });
  const [visible, moreProducts] = useMore(
    shown,
    [q, cat, low, tab, sort].join(),
  );
  const sum = (f) => fa(items.reduce((s, p) => s + f(p), 0));

  const value = items.reduce((s, p) => s + p.qty * (p.buy || 0), 0);
  const logout = async () => {
    await fetch("/api/login", { method: "DELETE" });
    location.assign("/login");
  };
  const status = (p) =>
    p.qty === 0
      ? ["out", "تمام‌شده"]
      : isLow(p)
        ? ["warn", "رو به اتمام"]
        : ["ok", "موجود"];
  const flash = (e) => {
    const color = { background: "var(--main)", color: "var(--bg)" };
    e.currentTarget.animate([color, color], 100);
  };
  return (
    <div className="app">
      <button
        className="menu-btn"
        onClick={() => setOpen(true)}
        aria-label="باز کردن منو"
      >
        <Menu size={22} />
      </button>
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={open ? "open" : ""} onClick={() => setOpen(false)}>
        <strong>انبار آلوین</strong>
        {[
          ["dash", "داشبورد", LayoutDashboard],
          ["items", "کالاها", Package],
          ["moves", "تاریخچه", History],
          ["suppliers", "تأمین‌کنندگان", Truck],
          ["customers", "مشتریان", Users],
          ["orders", "سفارش خرید", ClipboardList],
        ].map(([id, name, Icon]) => (
          <button
            key={id}
            className={tab === id ? "primary" : ""}
            onClick={() => setTab(id)}
          >
            <Icon size={18} />
            {name}
          </button>
        ))}
        <button onClick={logout}>
          <LogOut size={18} />
          خروج
        </button>
      </aside>
      <main>
        <header>
          <h1>خوش آمدید</h1>
          <button onClick={theme} aria-label="تغییر حالت شب و روز">
            <Sun className="sun" size={20} />
            <Moon className="moon" size={20} />
          </button>
        </header>
        <section className="stats">
          <div>
            <span>کل کالاها</span>
            <b>{fa(items.length)}</b>
          </div>
          <div>
            <span>تعداد در انبار</span>
            <b>{fa(items.reduce((s, p) => s + p.qty, 0))}</b>
          </div>
          <button
            className={low ? "on" : ""}
            onClick={() => {
              setLow(!low);
              setTab("items");
            }}
          >
            <span>رو به اتمام</span>
            <b>{fa(items.filter(isLow).length)}</b>
          </button>
          <div>
            <span>ارزش انبار (ریال)</span>
            <b>{fa(value * 10)}</b>
          </div>
        </section>
        {tab === "dash" && <Dashboard items={items} moves={moves} />}
        {["dash", "items"].includes(tab) && (
          <nav>
              <button
                className={edit && !edit.id ? "primary" : ""}
                onClick={() => setEdit(edit && !edit.id ? null : {})}
              >
                افزودن کالا
              </button>
              <a className="btn" href="/api/excel" onClick={flash}>
                خروجی اکسل
              </a>
              <label className="btn" onClick={flash}>
                ورود از اکسل
                <input
                  type="file"
                  accept=".xlsx"
                  hidden
                  onChange={(e) => {
                    const f = new FormData();
                    f.append("file", e.target.files[0]);
                    e.target.value = "";
                    send("/api/excel", "POST", f, "فایل وارد شد");
                  }}
                />
              </label>
              <button onClick={() => setAsk({ type: "all" })}>حذف همه</button>
          </nav>
        )}
        <div role="status">{msg && <div className="toast">{msg}</div>}</div>
        {edit && ["dash", "items"].includes(tab) && (
          <form
            className="product-form"
            key={edit.id || "new"}
            onSubmit={submit}
          >
            {Object.entries(fields)
              .filter(([k]) => !(edit.id && k === "qty"))
              .map(([k, t]) => (
                <label key={k}>
                  {t}
                  {k === "buy" || k === "sell" ? (
                    <PriceInput name={k} defaultValue={edit[k]} />
                  ) : (
                    <input
                      name={k}
                      defaultValue={edit[k]}
                      required={k === "sku" || k === "name"}
                    />
                  )}
                </label>
              ))}
            <label className="btn pick" title="انتخاب عکس محصول">
              <ImagePlus size={22} />
              <span>عکس محصول</span>
              <input
                type="file"
                name="image"
                accept="image/*"
                onChange={(e) => {
                  e.target.previousSibling.textContent =
                    e.target.files[0]?.name || "عکس محصول";
                }}
              />
            </label>
            <button className="primary">ذخیره کالا</button>
            <button type="button" onClick={() => setEdit(null)}>
              انصراف
            </button>
          </form>
        )}
        {["suppliers", "customers", "orders"].includes(tab) ? (
          <Extra tab={tab} items={items} send={send} />
        ) : tab !== "moves" ? (
          <section className="card">
            <div className="filters">
              <input
                placeholder="جستجوی نام، کد یا محل"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <select value={cat} onChange={(e) => setCat(e.target.value)}>
                <option value="">همه دسته‌ها</option>
                {[...new Set(items.map((p) => p.category).filter(Boolean))].map(
                  (c) => (
                    <option key={c}>{c}</option>
                  ),
                )}
              </select>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                aria-label="مرتب‌سازی"
              >
                <option value="az">الفبا: الف تا ی</option>
                <option value="za">الفبا: ی تا الف</option>
                <option value="new">آخرین اضافه‌شده‌ها</option>
              </select>
            </div>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    {[
                      "نام",
                      "کد",
                      "دسته",
                      "محل",
                      "تعداد",
                      "قیمت فروش",
                      "وضعیت",
                      "عملیات",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visible.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <a className="prod" href={"/product/" + p.id}>
                          <ProductImage sku={p.sku} ver={ver} />
                          <span className="name" title={p.name}>
                            {p.name}
                          </span>
                        </a>
                      </td>
                      <td>{p.sku}</td>
                      <td>{p.category}</td>
                      <td>{p.location}</td>
                      <td>{fa(p.qty)}</td>
                      <td>{fa(p.sell * 10)}</td>
                      <td>
                        <span className={"badge " + status(p)[0]}>
                          {status(p)[1]}
                        </span>
                      </td>
                      <td>
                        <button onClick={() => stock(p, 1)}>ورود</button>
                        <button onClick={() => stock(p, -1)}>خروج</button>
                        <button
                          onClick={() => {
                            setEdit(p);
                            scrollTo(0, 0);
                          }}
                        >
                          ویرایش
                        </button>
                        <button onClick={() => setAsk({ p, type: "delete" })}>
                          حذف
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {moreProducts}
            {!shown.length && <p>کالایی نیست. «افزودن کالا» را بزنید.</p>}
          </section>
        ) : (
          <HistoryList moves={moves} />
        )}
      </main>
      {ask && (
        <Dialog
          type={ask.type}
          name={ask.p?.name ?? "همه‌ی کالاها"}
          onClose={() => setAsk(null)}
          onConfirm={confirmAsk}
        />
      )}
    </div>
  );
}
