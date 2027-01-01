import type { Metadata } from "next";
import { Fredoka, Inter } from "next/font/google";
import "./globals.css";
import { EVENT_INFO } from "@/lib/config";
import { AuthProvider } from "@/lib/auth";
import { MotionRoot } from "@/components/motion/MotionRoot";
import { SkipLink } from "@/components/layout/SkipLink";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { MobileRegisterBar } from "@/components/layout/MobileRegisterBar";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(EVENT_INFO.siteUrl),
  title: {
    default: `${EVENT_INFO.name} — ${EVENT_INFO.tagline} | ${EVENT_INFO.institution}`,
    template: `%s | ${EVENT_INFO.name}`,
  },
  description: `${EVENT_INFO.name} (${EVENT_INFO.tagline}) — ${EVENT_INFO.description} hosted by ${EVENT_INFO.institution} on ${EVENT_INFO.datesLabel}.`,
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: EVENT_INFO.name,
    title: `${EVENT_INFO.name} — ${EVENT_INFO.tagline}`,
    description: `${EVENT_INFO.description} · ${EVENT_INFO.institution} · ${EVENT_INFO.datesLabel}`,
  },
  twitter: {
    card: "summary_large_image",
    title: `${EVENT_INFO.name} — ${EVENT_INFO.tagline}`,
    description: `${EVENT_INFO.description} · ${EVENT_INFO.institution} · ${EVENT_INFO.datesLabel}`,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fredoka.variable} ${inter.variable}`}>
      <body className="min-h-screen flex flex-col bg-off-white text-ink font-sans">
        <MotionRoot>
          <AuthProvider>
            <SkipLink />
            <SiteHeader />
            <main id="main-content" className="flex-1">
              {children}
            </main>
            <SiteFooter />
            <MobileRegisterBar />
          </AuthProvider>
        </MotionRoot>
      </body>
    </html>
  );
}
