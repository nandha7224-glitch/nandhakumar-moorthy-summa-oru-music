import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "NANDHA LISTERN — Feel Every Beat. Relive Every Era.",
    template: "%s · NANDHA LISTERN",
  },
  description:
    "NANDHA LISTERN is an AI-powered Tamil music streaming platform: 7,500+ real Tamil songs across every era, artist discographies, movie albums, curated collections, instant search, NANDHA AI recommendations and a high-quality player.",
  applicationName: "NANDHA LISTERN",
  keywords: ["Tamil music", "Tamil songs", "90s Tamil hits", "Tamil playlists", "AI music assistant", "NANDHA LISTERN"],
};

export const viewport: Viewport = {
  themeColor: "#05050a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
