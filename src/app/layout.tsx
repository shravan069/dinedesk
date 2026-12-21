import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DineDesk - Restaurant Ordering Platform",
  description:
    "DineDesk is a restaurant ordering and table management platform: digital menus, online orders, table reservations and a live kitchen board.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
