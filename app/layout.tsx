import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GALAGA // NEON RAIDERS",
  description: "네온 아케이드 우주 전투 게임 — 적 편대를 격추하고 지구를 지켜라.",
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ko"><body>{children}</body></html>;
}
