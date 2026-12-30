import { readFile } from "node:fs/promises";
import path from "node:path";

export async function GET(req) {
  const file = path.basename(decodeURIComponent(new URL(req.url).pathname));
  try {
    return new Response(await readFile(path.join("public/products", file)),
      { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-cache" } });
  } catch {
    return new Response(null, { status: 404 });
  }
}