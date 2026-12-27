import type { Metadata } from "next";
import { Figtree, JetBrains_Mono, Paytone_One } from "next/font/google";
import "./globals.css";
import "./game.css";

const sans = Figtree({ variable: "--font-sans-stack", subsets: ["latin"], display: "swap" });
const display = Paytone_One({ variable: "--font-display-stack", subsets: ["latin"], weight: "400", display: "swap" });
const mono = JetBrains_Mono({ variable: "--font-mono-stack", subsets: ["latin"], display: "swap" });

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : "http://localhost:3000"),
  title: { default: "The Search Engines Book", template: "%s · The Search Engines Book" },
  description:
    "Learn how search engines work by building one. Thirteen small puzzles, thirteen wagons, and at the end a train that really searches. Free, in your browser, no sign-up.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        {/* Apply the stored theme before paint so there is no flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('book-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t)}}catch(e){}`,
          }}
        />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}
