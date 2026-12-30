"use client";
import { useEffect, useRef, useState } from "react";
import { PackagePlus, PackageMinus, Trash2 } from "lucide-react";

const types = {
  in: [PackagePlus, "ورود کالا", "ثبت ورود"],
  out: [PackageMinus, "خروج کالا", "ثبت خروج"],
  delete: [Trash2, "حذف شود؟", "بله، حذف"],
  all: [Trash2, "همه حذف شوند؟", "بله، همه حذف شوند"],
};

export default function Dialog({ type, name, onClose, onConfirm }) {
  const ref = useRef(null);
  const [n, setN] = useState("");
  const [reason, setReason] = useState("فروش");
  const [Icon, title, action] = types[type];
  useEffect(() => {
    if (!ref.current.open) ref.current.showModal();
  }, []);

  function submit(e) {
    e.preventDefault();
    onConfirm(Number(n), reason);
    onClose();
  }
  return (
    <dialog ref={ref} className="modal" onClose={onClose}>
      <form onSubmit={submit}>
        <Icon size={44} />
        <h2>{title}</h2>
        <p>{name}</p>
        {(type === "in" || type === "out") && (
          <input
            inputMode="numeric"
            placeholder="تعداد"
            autoFocus
            required
            pattern="[1-9][0-9]*"
            value={n}
            onChange={(e) =>
              setN(
                e.target.value
                  .replace(/[۰-۹٠-٩]/g, (d) => d.charCodeAt(0) & 15)
                  .replace(/\D/g, ""),
              )
            }
          />
        )}
        {type === "all" && (
          <input required pattern="حذف" placeholder="بنویسید: حذف" autoFocus />
        )}
        {type === "out" && (
          <select value={reason} onChange={(e) => setReason(e.target.value)}>
            <option>فروش</option>
            <option>خرابی یا شکستگی</option>
            <option>مرجوعی به تأمین‌کننده</option>
            <option>اصلاح موجودی</option>
          </select>
        )}
        <div>
          <button
            className={
              type === "delete" || type === "all" ? "danger" : "primary"
            }
          >
            {action}
          </button>
          <button type="button" onClick={onClose}>
            انصراف
          </button>
        </div>
      </form>
    </dialog>
  );
}
