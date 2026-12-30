import "./globals.css";
import FieldErrors from "./field-errors";
export const metadata = {
  title: "Alvin's inventory",
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
};
export const viewport = { width: "device-width", initialScale: 1 };
export default function Layout({ children }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;700&display=swap"
          rel="stylesheet"
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{document.documentElement.dataset.theme=localStorage.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch{}",
          }}
        />
      </head>
      <body>
        {children}
        <FieldErrors />
      </body>
    </html>
  );
}
