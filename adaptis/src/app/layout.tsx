import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "Adaptis · Catch every learning gap the next morning",
  description: "AI teaching assistant demo for 6th grade math (sample data only).",
  applicationName: "Adaptis",
  appleWebApp: { capable: true, title: "Adaptis", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#24632C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
        <RegisterSW />
      </body>
    </html>
  );
}
