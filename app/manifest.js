export default function manifest() {
  return {
    name: "انبار بلور و سماور",
    short_name: "انبار",
    start_url: "/",
    display: "standalone",
    lang: "fa",
    dir: "rtl",
    background_color: "#eef3f2",
    theme_color: "#0f5c5a",
    icons: [192, 512].map((s) => ({
      src: `/icon-${s}.png`,
      sizes: `${s}x${s}`,
      type: "image/png",
    })),
  };
}
