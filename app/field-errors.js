"use client";
import { useEffect } from "react";

function message(el) {
  const v = el.validity;
  const label = el.closest("label")?.firstChild?.textContent?.trim()
    || el.placeholder || el.getAttribute("aria-label") || "این مورد";
  if (v.customError) return el.validationMessage;
  if (v.valueMissing) return el.tagName === "SELECT" ? "یک مورد را انتخاب کنید" : `«${label}» را وارد کنید`;
  if (v.tooShort) return `حداقل ${el.minLength.toLocaleString("fa-IR")} حرف وارد کنید`;
  if (v.patternMismatch) return el.pattern === "حذف" ? "کلمه‌ی «حذف» را بنویسید" : "عددی بزرگ‌تر از صفر بنویسید";
  return "مقدار واردشده درست نیست";
}

export default function FieldErrors() {
  useEffect(() => {
    const notes = new Map();
    const place = () => notes.forEach((note, el) => {
      const f = el.form.getBoundingClientRect(), r = el.getBoundingClientRect();
      Object.assign(note.style, { top: r.bottom - f.top + 2 + "px", left: r.left - f.left + "px", width: r.width + "px" });
    });
    const remove = (el) => {
      const form = notes.get(el)?.parentElement;
      notes.get(el)?.remove();
      notes.delete(el);
      el.removeAttribute("aria-invalid");
      if (form && !form.querySelector(".field-error")) form.classList.remove("has-errors");
    };
    const invalid = (e) => {
      const el = e.target;
      if (!el.form) return;
      e.preventDefault();
      if (!notes.has(el)) {
        const note = document.createElement("small");
        note.className = "field-error";
        note.setAttribute("role", "alert");
        el.form.append(note);
        notes.set(el, note);
      }
      notes.get(el).textContent = message(el);
      el.setAttribute("aria-invalid", "true");
      el.form.classList.add("has-errors");
      if (el.form.querySelector(":invalid") === el) el.focus();
      requestAnimationFrame(place);
    };
    const check = () => setTimeout(() => {
      notes.forEach((_, el) => { if (!el.isConnected || el.validity.valid) remove(el); });
      place();
    });
    const events = ["input", "change", "click"];
    document.addEventListener("invalid", invalid, true);
    events.forEach((n) => document.addEventListener(n, check));
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("invalid", invalid, true);
      events.forEach((n) => document.removeEventListener(n, check));
      window.removeEventListener("resize", place);
    };
  }, []);
  return null;
}