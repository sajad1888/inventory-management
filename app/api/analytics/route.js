import { query, handle } from "../../../lib/db";
export const dynamic = "force-dynamic";

const day = "(m.at AT TIME ZONE 'Asia/Tehran')::date";
const today = "(now() AT TIME ZONE 'Asia/Tehran')::date";
const sales = `WITH s AS (SELECT m.product_id, ${today} - ${day} AS ago, -m.change AS q,
  COALESCE(m.price,p.sell) AS price, COALESCE(m.cost,p.buy) AS cost
  FROM moves m JOIN products p ON p.id=m.product_id
  WHERE m.note='فروش' OR m.note LIKE 'فاکتور %' OR m.note LIKE 'ابطال فاکتور%')`;

export const GET = handle(async (r) => {
  const n = Number(new URL(r.url).searchParams.get("days"));
  const days = [7, 14, 30].includes(n) ? n : 30;
  const role = r.headers.get("x-role");
  const money = !role || ["manager", "accountant"].includes(role);
  const daily = await query(`${sales} SELECT ago, SUM(q)::float AS qty, SUM(q*price)::float AS amount,
    SUM(CASE WHEN price>0 AND cost>0 THEN q*(price-cost) ELSE 0 END)::float AS profit
    FROM s WHERE ago < $1 GROUP BY ago`, [days * 2]);
  const reorder = await query(`${sales} SELECT p.id, p.name, p.qty, (SUM(s.q)/30.0)::float AS rate
    FROM s JOIN products p ON p.id=s.product_id WHERE p.active AND s.ago<30
    GROUP BY p.id HAVING SUM(s.q)>0 AND p.qty*30.0/SUM(s.q) <= 30
    ORDER BY p.qty*1.0/SUM(s.q) LIMIT 8`);
  const dead = money ? await query(`${sales} SELECT id, name, qty, (qty*buy)::float AS value
    FROM products p WHERE active AND qty>0
    AND NOT EXISTS(SELECT 1 FROM s WHERE s.product_id=p.id AND s.ago<60 AND s.q>0)
    AND EXISTS(SELECT 1 FROM moves WHERE product_id=p.id AND at < now() - interval '60 days')
    ORDER BY qty*buy DESC LIMIT 8`) : [];
  if (!money) daily.forEach((d) => { delete d.amount; delete d.profit; });
  return Response.json({ days, money, daily, reorder, dead });
});