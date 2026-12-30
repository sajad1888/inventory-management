import { query, handle } from "../../../lib/db";
export const dynamic = "force-dynamic";

export const GET = handle(async () =>
  Response.json(await query("SELECT * FROM contacts WHERE active ORDER BY name")));

export const POST = handle(async (r) => {
  const { type, name, phone } = await r.json();
  if (!["suppliers", "customers"].includes(type) || !name?.trim()) throw new Error("نام لازم است");
  await query("INSERT INTO contacts(type,name,phone) VALUES($1,$2,$3)", [type, name.trim(), phone]);
});

export const DELETE = handle(async (r) => {
  const s = new URL(r.url).searchParams;
  if (s.get("all")) await query("UPDATE contacts SET active=false WHERE type=$1", [s.get("all")]);
  else await query("UPDATE contacts SET active=false WHERE id=$1", [s.get("id")]);
});