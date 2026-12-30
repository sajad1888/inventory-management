import { NextResponse } from "next/server";
import { valid } from "./lib/auth";

export async function middleware(req) {
  const origin = req.headers.get("origin");
  if (req.method !== "GET" && origin && new URL(origin).host !== req.headers.get("host"))
    return new NextResponse("Forbidden", { status: 403 });
  const path = req.nextUrl.pathname;
  if (path === "/login" || path === "/api/login") return;
  if (await valid(req.cookies.get("session")?.value)) return;
  if (path.startsWith("/api/"))
    return NextResponse.json({ error: "ورود لازم است" }, { status: 401 });
  return NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/((?!_next|manifest.webmanifest|icon|sw.js|offline.html).*)"] };