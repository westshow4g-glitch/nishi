import type { Metadata, Viewport } from "next";
import { Azeret_Mono, Noto_Sans_JP } from "next/font/google";
import "./globals.css";

/*
 * Typography after UNIVERSAL VERNACULAR (uvwork.xyz): a monospaced face for
 * Latin letters and digits (they use the paid ABC Favorit Mono; the owner
 * chose the free Azeret Mono) with Noto Sans JP for Japanese.
 * next/font self-hosts both, so the browser never contacts Google.
 */
// A variable font: one file covers every weight the UI uses (200–500).
const mono = Azeret_Mono({
  subsets: ["latin"],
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
  title: "StudyBASE",
  description: "勉強時間を記録して、グラフで振り返るアプリ",
  applicationName: "StudyBASE",
  // Opens full-screen, without Safari's bars, when started from the iPhone home screen.
  appleWebApp: { title: "StudyBASE", statusBarStyle: "default" },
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
