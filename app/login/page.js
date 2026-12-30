"use client";
import { useState } from "react";

export default function Login() {
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    const password = new FormData(e.target).get("password");
    const r = await fetch("/api/login", { method: "POST", body: JSON.stringify({ password }) });
    if (r.ok) location.assign("/");
    else setError((await r.json()).error);
  }
  return (
    <form className="login" onSubmit={submit}>
      <h1>ورود به انبار</h1>
      <input name="password" type="password" placeholder="رمز عبور" required autoFocus />
      <button className="primary">ورود</button>
      <p role="alert">{error}</p>
    </form>
  );
}