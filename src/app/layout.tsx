import type { Metadata, Viewport } from "next";
import { Inter, Manrope } from "next/font/google";
import { MotionProvider } from "@/components/animate-ui";
import "./globals.css";

const manrope = Manrope({
  weight: ["500", "600", "700", "800"],
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#173D32",
};

export const metadata: Metadata = {
  title: {
    default: "Trademore Progressive Youth Association (TPYA)",
    template: "%s | TPYA",
  },
  description:
    "Official digital portal of Trademore Progressive Youth Association (TPYA) — connecting youth across Trademore Estate through verified membership, opportunities, enterprise marketplace, and community programmes.",
  applicationName: "TPYA Portal",
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "Trademore Progressive Youth Association (TPYA)",
    title: "Trademore Progressive Youth Association (TPYA)",
    description:
      "Verified membership, opportunities, youth enterprise marketplace, community events, and official notices for Trademore Estate youth.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Trademore Progressive Youth Association (TPYA)",
    description:
      "Official digital portal for Trademore Progressive Youth Association (TPYA).",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
