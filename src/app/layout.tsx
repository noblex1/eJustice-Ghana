import type { Metadata, Viewport } from "next";
import {
  Libre_Baskerville,
  Montserrat,
} from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

// Libre Baskerville — institutional serif (closest to Baskerville)
const baskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-baskerville",
  display: "swap",
});

// Montserrat — labels, navigation, buttons
const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "eJustice Ghana — A Connected Justice System",
    template: "%s — eJustice Ghana",
  },
  description:
    "A digital justice and court-management platform for approved public legal information and authorised court workflows in Ghana.",
  icons: {
    icon: [
      { url: "/images/logo.jpeg" },
      { url: "/images/logo.jpeg", sizes: "32x32", type: "image/jpeg" },
      { url: "/images/logo.jpeg", sizes: "16x16", type: "image/jpeg" },
    ],
    apple: [
      { url: "/images/logo.jpeg" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1f3a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${baskerville.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-paper text-text">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
        {/* Vercel Web Analytics — records page views and visitors on the
            deployed site. It is a no-op outside a Vercel deployment, so
            local runs are never counted. */}
        <Analytics />
      </body>
    </html>
  );
}
