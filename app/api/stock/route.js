import { query, tx, move, handle } from "../../../lib/db";
export const dynamic = "force-dynamic";
export const GET = handle(async () => Response.json(await query(
  "SELECT m.*, p.name FROM moves m JOIN products p ON p.id=m.product_id ORDER BY m.id DESC LIMIT 1000")));
export const POST = handle(async (r) => {
  const { id, change, note } = await r.json();
  if (!Number.isSafeInteger(change) || !change) throw new Error("تعداد نامعتبر است");
  await tx(async (c) => {
    const res = await c.query("UPDATE products SET qty=qty+$1 WHERE id=$2 AND active AND qty+$1>=0", [change, id]);
    if (!res.rowCount) throw new Error("موجودی کافی نیست");
    await move(c, id, change, note || "");
  });
});
