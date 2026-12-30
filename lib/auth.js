const enc = new TextEncoder();
export async function sign(exp) {
  const key = await crypto.subtle.importKey("raw", enc.encode(process.env.ADMIN_PASSWORD),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(String(exp)));
  return exp + "." + Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function valid(token = "") {
  const exp = Number(token.split(".")[0]);
  return !!process.env.ADMIN_PASSWORD && exp > Date.now() && token === (await sign(exp));
}