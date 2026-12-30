import { query, tx, move, handle } from "../../../lib/db";
export const dynamic = "force-dynamic";

export const GET = handle(async () => Response.json(await query(
  `SELECT o.*, c.name AS supplier, p.name AS product FROM orders o
   JOIN contacts c ON c.id=o.supplier_id JOIN products p ON p.id=o.product_id
   ORDER BY o.id DESC`)));

export const POST = handle(async (r) => {
  const d = await r.json();
  const qty = Number(d.qty);
  if (!Number.isSafeInteger(qty) || qty < 1) throw new Error("تعداد نامعتبر است");
  const rows = await query(`INSERT INTO orders(supplier_id,product_id,qty)
    SELECT c.id, p.id, $3::int FROM contacts c, products p
    WHERE c.id=$1 AND c.type='suppliers' AND c.active AND p.id=$2 AND p.active RETURNING id`,
    [d.supplier_id, d.product_id, qty]);
  if (!rows.length) throw new Error("تأمین‌کننده یا کالا پیدا نشد");
});

export const PUT = handle(async (r) => {
  const { id } = await r.json();
  await tx(async (c) => {
    const [o] = (await c.query("UPDATE orders SET received=true WHERE id=$1 AND NOT received RETURNING *", [id])).rows;
    if (!o) throw new Error("این سفارش قبلاً دریافت شده");
    const res = await c.query("UPDATE products SET qty=qty+$1 WHERE id=$2 AND active", [o.qty, o.product_id]);
    if (!res.rowCount) throw new Error("این کالا حذف شده است");
    await move(c, o.product_id, o.qty, "دریافت سفارش");
  });
});