import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import "./projects.css";
import "./sky.css";
import "./experience.css";
import "./fall.css";

export const metadata: Metadata = {
  title: "Aswin Panengal — Portfolio Reel",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
