import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Launchpad — Client project tracker",
    template: "%s · Launchpad",
  },
  description:
    "A calm, focused workspace for tracking client projects from kickoff to handoff.",
};

export const viewport: Viewport = {
  themeColor: "#F4F6ED",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
