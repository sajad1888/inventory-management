import pg from "pg";
pg.types.setTypeParser(20, Number); // ستون‌های BIGINT به عدد تبدیل شوند
const pool = (globalThis.pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL }));
const schema = `CREATE TABLE IF NOT EXISTS products(id SERIAL PRIMARY KEY, sku TEXT UNIQUE NOT NULL, name TEXT NOT NULL,
 category TEXT, location TEXT, buy BIGINT DEFAULT 0, sell BIGINT DEFAULT 0,
 qty INTEGER DEFAULT 0 CHECK(qty>=0), min INTEGER DEFAULT 0, active BOOLEAN DEFAULT true);
CREATE TABLE IF NOT EXISTS moves(id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id),
 change INTEGER NOT NULL, note TEXT, at TIMESTAMPTZ DEFAULT now());CREATE TABLE IF NOT EXISTS contacts(id SERIAL PRIMARY KEY, type TEXT NOT NULL,
 name TEXT NOT NULL, phone TEXT, active BOOLEAN DEFAULT true);
CREATE TABLE IF NOT EXISTS orders(id SERIAL PRIMARY KEY,
 supplier_id INTEGER NOT NULL REFERENCES contacts(id),
 product_id INTEGER NOT NULL REFERENCES products(id),
 qty INTEGER NOT NULL CHECK(qty>0), received BOOLEAN DEFAULT false,
 at TIMESTAMPTZ DEFAULT now());ALTER TABLE moves ADD COLUMN IF NOT EXISTS price BIGINT, ADD COLUMN IF NOT EXISTS cost BIGINT;
CREATE OR REPLACE FUNCTION move_price() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN SELECT sell, buy INTO NEW.price, NEW.cost FROM products WHERE id=NEW.product_id; RETURN NEW; END $$;
DROP TRIGGER IF EXISTS move_price_t ON moves;
CREATE TRIGGER move_price_t BEFORE INSERT ON moves FOR EACH ROW EXECUTE FUNCTION move_price();
CREATE INDEX IF NOT EXISTS moves_product_idx ON moves(product_id);`;
let ready;
const init = () => (ready ??= pool.query(schema).catch((e) => { ready = null; throw e; }));
export async function query(sql, params) {
  await init();
  return (await pool.query(sql, params)).rows;
}
export async function tx(fn) {
  await init();
  const c = await pool.connect();
  try { await c.query("BEGIN"); const r = await fn(c); await c.query("COMMIT"); return r; }
  catch (e) { await c.query("ROLLBACK"); throw e; }
  finally { c.release(); }
}
// ارقام فارسی و عربی را به انگلیسی تبدیل می‌کند
const en = (v) => String(v ?? "").replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15).replace(/[,٬\s]/g, "");
function num(v, old = 0) {
  if (en(v) === "") return old;
  const n = Number(en(v));
  if (!Number.isSafeInteger(n) || n < 0) throw new Error("عدد نامعتبر: " + v);
  return n;
}
export const move = (c, id, change, note) =>
  c.query("INSERT INTO moves(product_id,change,note) VALUES($1,$2,$3)", [id, change, note]);

export async function save(c, d, id) {
  const sku = String(d.sku ?? "").trim(), name = String(d.name ?? "").trim();
  if (!sku || !name) throw new Error("کد و نام کالا لازم است");
  const [same] = (await c.query("SELECT * FROM products WHERE sku=$1 FOR UPDATE", [sku])).rows;
  if (same && same.id !== id) {
    if (id || same.active) throw new Error("این کد قبلاً ثبت شده: " + sku);
    id = same.id;
  }
  const old = id ? (await c.query("SELECT * FROM products WHERE id=$1 FOR UPDATE", [id])).rows[0] : {};
  if (!old) throw new Error("کالا پیدا نشد");
  const qty = num(d.qty, old.qty);
  const row = [sku, name, String(d.category ?? "").trim(), String(d.location ?? "").trim(),
    num(d.buy, old.buy), num(d.sell, old.sell), qty, num(d.min, old.min)];
  if (id) await c.query("UPDATE products SET sku=$1,name=$2,category=$3,location=$4,buy=$5,sell=$6,qty=$7,min=$8,active=true WHERE id=$9", [...row, id]);
  else id = (await c.query("INSERT INTO products(sku,name,category,location,buy,sell,qty,min) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id", row)).rows[0].id;
  if (qty !== (old.qty || 0)) await move(c, id, qty - (old.qty || 0), "ثبت/اصلاح موجودی");
}
export const list = () => query("SELECT * FROM products WHERE active ORDER BY name");
export const handle = (fn) => async (req) => {
  try { return (await fn(req)) ?? Response.json({ ok: true }); }
  catch (e) { console.error(e); return Response.json({ error: e.message || "خطای دیتابیس" }, { status: 400 }); }
};
