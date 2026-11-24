import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans_Arabic, Readex_Pro } from "next/font/google";
import "./globals.css";

const body = IBM_Plex_Sans_Arabic({
  variable: "--nf-body",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
});

const display = Readex_Pro({
  variable: "--nf-display",
  subsets: ["arabic", "latin"],
  weight: ["500", "600", "700"],
});

const mono = IBM_Plex_Mono({
  variable: "--nf-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "نموذج GOVX الأولي",
  description: "نموذج أولي تفاعلي لفكرة GOVX: رحلة تجديد وثيقة افتراضية مع القياس والتنبؤ والتدخل المحكوم بمستوى الخطورة، ومحاكاة للتجربة المضبوطة.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ar" dir="rtl" className={`${body.variable} ${display.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
