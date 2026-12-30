import { query, handle } from "../../../../lib/db";
export const dynamic = "force-dynamic";

export const GET = handle(async (r) => {
  const id = Number(new URL(r.url).pathname.split("/").pop());
  const [product] = await query("SELECT * FROM products WHERE id=$1 AND active", [id]);
  if (!product) throw new Error("کالا پیدا نشد");
  const role = r.headers.get("x-role");
  if (role && !["manager", "accountant"].includes(role)) delete product.buy;
  const moves = await query("SELECT * FROM moves WHERE product_id=$1 ORDER BY id DESC", [id]);
  // اگر فاکتور یا سفارش را اضافه نکرده باشید، خالی برمی‌گردد
  const invoices = await query("SELECT * FROM invoices WHERE items @> $1::jsonb ORDER BY id DESC",
    [JSON.stringify([{ id }])]).catch(() => []);
  const orders = role === "seller" || role === "warehouse" ? [] : await query(
    "SELECT o.*, c.name AS supplier FROM orders o JOIN contacts c ON c.id=o.supplier_id WHERE product_id=$1 ORDER BY o.id DESC",
    [id]).catch(() => []);
  return Response.json({ product, moves, invoices, orders });
});