import { query, tx, save, list, handle } from "../../../lib/db";
export const dynamic = "force-dynamic";
export const GET = handle(async () => Response.json(await list()));
export const POST = handle(async (r) => {
  const d = await r.json();
  await tx((c) => save(c, d));
});
export const PUT = handle(async (r) => {
  const { qty, ...d } = await r.json();
  await tx((c) => save(c, d, d.id));
});
export const DELETE = handle(async (r) => {
  const s = new URL(r.url).searchParams;
  if (s.get("all"))
    await query("UPDATE products SET active=false WHERE active");
  else
    await query("UPDATE products SET active=false WHERE id=$1", [s.get("id")]);
});
