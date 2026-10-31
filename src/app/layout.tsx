import type { Metadata, Viewport } from "next";
import {
  Newsreader,
  Libre_Baskerville,
  Montserrat,
} from "next/font/google";
import "./globals.css";

// Newsreader — display serif for headlines and editorial voice
const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

// Libre Baskerville — institutional serif for reference numbers and
// document-like surfaces (the closest public webface to Baskerville)
const baskerville = Libre_Baskerville({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-baskerville",
  display: "swap",
});

// Montserrat — uppercase micro-labels, navigation, buttons, badges
const montserrat = Montserrat({
  subsets: ["latin"],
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
};

export const viewport: Viewport = {
  themeColor: "#0b1f3a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${baskerville.variable} ${montserrat.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-paper text-text">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
