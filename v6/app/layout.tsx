import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { VersionToggle } from "@/components/version-toggle";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://launchcommand.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Launch Command — Write one brief. Get your whole launch campaign.",
    template: "%s · Launch Command",
  },
  description:
    "Launch Command turns the facts about your product into Meta ads, Google ads, emails and a landing page that all say the same thing.",
  keywords: ["AI marketing", "campaign generator", "ad copy generator", "landing page generator", "email sequence AI"],
  openGraph: {
    type: "website",
    url: SITE_URL,
    title: "Write one brief. Get your whole launch campaign.",
    description:
      "Launch Command turns the facts about your product into Meta ads, Google ads, emails and a landing page that all say the same thing.",
    siteName: "Launch Command",
  },
  twitter: {
    card: "summary_large_image",
    title: "Launch Command — write one brief, get your whole launch campaign",
    description:
      "One brief becomes Meta ads, Google ads, emails and a landing page that all say the same thing.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <VersionToggle />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
