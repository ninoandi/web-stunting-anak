import { Inter } from "next/font/google";
import type { ReactNode } from "react";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export default function ScreeningLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className={`${inter.variable} min-h-full`}
      style={{ fontFamily: "var(--font-inter), sans-serif" }}
    >
      {children}
    </div>
  );
}
