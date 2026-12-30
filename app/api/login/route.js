import { NextResponse } from "next/server";
import { sign } from "../../../lib/auth";

// بعد از ۱۰ رمز اشتباه، ورود ۵ دقیقه قفل می‌شود
let fails = 0, until = 0;

export async function POST(req) {
  if (Date.now() < until)
    return NextResponse.json({ error: "تلاش زیاد بود؛ چند دقیقه دیگر امتحان کنید" }, { status: 429 });
  const { password } = await req.json();
  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD) {
    if (++fails >= 10) { until = Date.now() + 5 * 60000; fails = 0; }
    await new Promise((r) => setTimeout(r, 1000));
    return NextResponse.json({ error: "رمز اشتباه است" }, { status: 401 });
  }
  fails = 0;
  const res = NextResponse.json({ ok: true });
  res.cookies.set("session", await sign(Date.now() + 7 * 864e5), {
    httpOnly: true, sameSite: "strict", maxAge: 7 * 86400,
    secure: req.nextUrl.protocol === "https:",
  });
  return res;
}
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete("session");
  return res;
}