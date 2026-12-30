import ExcelJS from "exceljs";
import { query, tx, handle } from "../../../../lib/db";
export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("سفارشات", { views: [{ rightToLeft: true }] });
  ws.columns = [["supplier", "تأمین‌کننده"], ["sku", "کد کالا"], ["qty", "تعداد"],
    ["product", "نام کالا"], ["status", "وضعیت"]].map(([key, header]) => ({ key, header, width: 20 }));
  ws.addRows(await query(`SELECT c.name AS supplier, p.sku, o.qty, p.name AS product,
    CASE WHEN o.received THEN 'دریافت شد' ELSE 'در انتظار' END AS status
    FROM orders o JOIN contacts c ON c.id=o.supplier_id
    JOIN products p ON p.id=o.product_id ORDER BY o.id DESC`));
  return new Response(await wb.xlsx.writeBuffer(), {
    headers: { "Content-Disposition": 'attachment; filename="orders.xlsx"' },
  });
});

export const POST = handle(async (r) => {
  const file = (await r.formData()).get("file");
  if (!file || file.size > 5e6) throw new Error("فایل xlsx تا ۵ مگابایت انتخاب کنید");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const rows = [];
  wb.worksheets[0].eachRow((row, i) => {
    const [supplier, sku, qty, , status] = [1, 2, 3, 4, 5].map((n) => row.getCell(n).text.trim());
    // ردیف‌هایی که وضعیت دارند قبلاً ثبت شده‌اند
    if (i > 1 && supplier && !status) rows.push({ i, supplier, sku, qty });
  });
  if (!rows.length) throw new Error("سفارش جدیدی در فایل نبود");
  await tx(async (c) => {
    for (const { i, supplier, sku, qty } of rows) {
      const n = Number(qty.replace(/[۰-۹]/g, (d) => d.charCodeAt(0) & 15));
      const [s] = (await c.query("SELECT id FROM contacts WHERE type='suppliers' AND name=$1 AND active", [supplier])).rows;
      const [p] = (await c.query("SELECT id FROM products WHERE sku=$1 AND active", [sku])).rows;
      if (!s || !p || !Number.isInteger(n) || n < 1)
        throw new Error(`ردیف ${i}: تأمین‌کننده، کد کالا یا تعداد اشتباه است`);
      await c.query("INSERT INTO orders(supplier_id,product_id,qty) VALUES($1,$2,$3)", [s.id, p.id, n]);
    }
  });
});