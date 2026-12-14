import type { Metadata, Viewport } from "next";
import { Noto_Sans_Devanagari, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { getCurrentUser } from "@/lib/server/auth";
import { AppShell } from "@/components/AppShell";
import { getLang } from "@/lib/server/lang";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
// Plus Jakarta Sans has no Hindi letters, so Devanagari text uses Noto Sans Devanagari (loaded only when Hindi is on screen).
const deva = Noto_Sans_Devanagari({ subsets: ["devanagari"], weight: ["400", "500", "600", "700", "800"], variable: "--font-deva", display: "swap", preload: false });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b1030",
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "ExamMentor AI",
  description: "Personal mock tests and mistake tracking for competitive exams in India.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [user, lang] = await Promise.all([getCurrentUser(), getLang()]);
  return (
    <html lang={lang === "HI" ? "hi" : "en"} className={`${jakarta.variable} ${deva.variable}`}>
      <body className="min-h-screen antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          {lang === "HI" ? "मुख्य भाग पर जाएँ" : "Skip to content"}
        </a>
        <AppShell user={user ? { name: user.name, role: user.role } : null} lang={lang}>{children}</AppShell>
      </body>
    </html>
  );
}
