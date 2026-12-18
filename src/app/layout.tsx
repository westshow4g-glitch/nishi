import type { Metadata, Viewport } from "next";
import { DM_Mono, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

/*
 * Typography after UNIVERSAL VERNACULAR (uvwork.xyz): a monospaced face for
 * Latin letters and digits (they use the paid ABC Favorit Mono; DM Mono is
 * a free, close substitute, slashed zero included) with Noto
 * Sans JP for Japanese.
 * next/font self-hosts both, so the browser never contacts Google.
 */
const mono = DM_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-latin",
  display: "swap",
});

const notoJp = Noto_Sans_JP({
  subsets: ["latin"],
  variable: "--font-jp",
  display: "swap",
  // The Japanese font is split into many small files by character range;
  // the browser downloads only the ranges a page uses, so don't preload.
  preload: false,
});

export const metadata: Metadata = {
  title: "勉強時間トラッカー",
  description: "勉強時間を記録して、グラフで振り返るアプリ",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecebe8" },
    { media: "(prefers-color-scheme: dark)", color: "#161615" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja" className={`${mono.variable} ${notoJp.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
