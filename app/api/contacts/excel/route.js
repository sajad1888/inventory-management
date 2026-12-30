import ExcelJS from "exceljs";
import { query, tx, handle } from "../../../../lib/db";
export const dynamic = "force-dynamic";

const typeOf = (r) => {
  const t = new URL(r.url).searchParams.get("type");
  if (!["suppliers", "customers"].includes(t)) throw new Error("نوع نامعتبر");
  return t;
};

export const GET = handle(async (r) => {
  const type = typeOf(r);
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("لیست", { views: [{ rightToLeft: true }] });
  ws.columns = [{ header: "نام", key: "name", width: 30 },
    { header: "تلفن", key: "phone", width: 20, style: { numFmt: "@" } }];
  ws.addRows(await query("SELECT name, phone FROM contacts WHERE type=$1 AND active ORDER BY name", [type]));
  return new Response(await wb.xlsx.writeBuffer(), {
    headers: { "Content-Disposition": `attachment; filename="${type}.xlsx"` },
  });
});

export const POST = handle(async (r) => {
  const type = typeOf(r);
  const file = (await r.formData()).get("file");
  if (!file || file.size > 5e6) throw new Error("فایل xlsx تا ۵ مگابایت انتخاب کنید");
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(await file.arrayBuffer());
  const ws = wb.worksheets[0];
  if (ws.getCell("A1").text !== "نام") throw new Error("ستون اول باید «نام» و دوم «تلفن» باشد");
  const rows = [];
  ws.eachRow((row, i) => {
    const name = row.getCell(1).text.trim();
    let phone = row.getCell(2).text.trim();
    if (/^9\d{9}$/.test(phone)) phone = "0" + phone;
    if (i > 1 && name) rows.push([type, name, phone]);
  });
  await tx(async (c) => {
    for (const row of rows) {
      const res = await c.query("UPDATE contacts SET phone=$3 WHERE type=$1 AND name=$2 AND active", row);
      if (!res.rowCount) await c.query("INSERT INTO contacts(type,name,phone) VALUES($1,$2,$3)", row);
    }
  });
});