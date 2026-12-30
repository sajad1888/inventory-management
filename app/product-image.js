"use client";
import { useState } from "react";
import { ImageOff } from "lucide-react";

function Frame({ src, alt, large }) {
  const [state, setState] = useState("loading");
  const check = (img) => {
    if (img?.complete) setState(img.naturalWidth ? "ok" : "error");
  };
  return (
    <span className={`thumb ${state}${large ? " large" : ""}`}>
      {state === "error"
        ? <ImageOff size={large ? 56 : 26} aria-label="بدون عکس" />
        : <img ref={check} src={src} alt={alt} loading="lazy"
            onLoad={() => setState("ok")} onError={() => setState("error")} />}
    </span>
  );
}

export default function ProductImage({ sku, ver = 0, alt = "", large }) {
  const src = `/products/${sku.replaceAll("/", "_")}.jpg?v=${ver}`;
  return <Frame key={src} src={src} alt={alt} large={large} />;
}