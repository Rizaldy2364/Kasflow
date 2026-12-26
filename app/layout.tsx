import { ServiceWorker } from "@/components/service-worker";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { ThemeColors } from "@/components/lampu-tema";
import "./globals.css";

const hanken = localFont({
  src: "../public/fonts/hanken-grotesk-latin-wght-normal.woff2",
  variable: "--font-hanken",
  weight: "100 900",
});

const instrument = localFont({
  src: "../public/fonts/instrument-serif-latin-400-normal.woff2",
  variable: "--font-instrument",
  adjustFontFallback: "Times New Roman",
});

export const viewport: Viewport = { viewportFit: "cover" };

export const metadata: Metadata = {
  title: { default: "Kashflow", template: "%s | Kashflow" },
  icons: { apple: { url: "/apple-touch-icon.png?v=4", sizes: "180x180", type: "image/png" } },
  description: "Pencatat pengeluaran harian sederhana dan cepat",
};

// Apply the saved theme before paint without blocking the document on cookies().
const initialTheme = String.raw`(() => {
  try {
    const mode = document.cookie.match(/(?:^|;\s*)tema=(terang|gelap)(?:;|$)/)?.[1];
    if (mode) document.documentElement.dataset.tema = mode;
  } catch { /* Keep the system theme if cookies are disabled. */ }
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      data-tema="sistem"
      suppressHydrationWarning
      lang="id"
      className={`${hanken.variable} ${instrument.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: initialTheme }} />
        <ThemeColors />
      </head>
      <body className="min-h-full bg-bg text-text-primary flex flex-col">
        {children}
        {process.env.NODE_ENV === "production" && <ServiceWorker />}
      </body>
    </html>
  );
}
