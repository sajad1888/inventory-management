import ExcelJS from "exceljs";
import { tx, save, list, handle } from "../../../lib/db";
export const dynamic = "force-dynamic";
const cols = [["sku","کد"],["name","نام"],["category","دسته"],["location","محل"],["buy","قیمت خرید"],["sell","قیمت فروش"],["qty","موجودی"],["min","حداقل"]];
export const GET = handle(async () => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("کالاها", { views: [{ rightToLeft: true }] });
  ws.columns = cols.map(([key, header]) => ({ key, header, width: 18 }));
  ws.getRow(1).font = { bold: true };
  ws.addRows(await list());
  return new Response(await wb.xlsx.writeBuffer(), { headers: { "Content-Disposition": 'attachment; filename="anbar.xlsx"' } });
});
export const POST = handle(async (r) => {
  const file = (await r.formData()).get("file");
  if (!file || file.size > 5e6) throw new Error("فایل xlsx تا ۵ مگابایت انتخاب کنید");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const ws = wb.worksheets[0];
  const head = ws.getRow(1).values;
  if (!cols.slice(0, 2).every(([, t]) => head.includes(t))) throw new Error("ستون‌های «کد» و «نام» پیدا نشد");
  const rows = [];
  ws.eachRow((row, i) => i > 1 && rows.push([row, i]));
  await tx(async (c) => {
    for (const [row, i] of rows) {
      const d = Object.fromEntries(cols.map(([k, t]) => [k, head.indexOf(t) > 0 ? row.getCell(head.indexOf(t)).text : undefined]));
      try {
        const found = (await c.query("SELECT id FROM products WHERE sku=$1", [d.sku.trim()])).rows[0];
        await save(c, d, found?.id);
      } catch (e) { throw new Error(`ردیف ${i}: ${e.message}`); }
    }
  });
});
