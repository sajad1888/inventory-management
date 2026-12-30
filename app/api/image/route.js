import { writeFile, mkdir } from "node:fs/promises";
import { query, handle } from "../../../lib/db";

export const POST = handle(async (r) => {
  const form = await r.formData();
  const file = form.get("file"), sku = String(form.get("sku")).trim();
  const [p] = await query("SELECT sku FROM products WHERE sku=$1 AND active", [sku]);
  if (!p || /[\\:*?"<>|]/.test(p.sku)) throw new Error("کد کالا برای ذخیره‌ی عکس مناسب نیست");
  if (!file || file.size > 2e6 || file.type !== "image/jpeg") throw new Error("عکس نامعتبر است");
  await mkdir("public/products", { recursive: true });
  await writeFile(`public/products/${p.sku.replaceAll("/", "_")}.jpg`, Buffer.from(await file.arrayBuffer()));
});