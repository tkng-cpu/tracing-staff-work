import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tracing Staff Work",
  description: "Daily task tracking with automatic carry-over reminders.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
