import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Valley Ridge SOP Builder",
  description: "One-page SOP configuration builder for Valley Ridge Group clients."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
