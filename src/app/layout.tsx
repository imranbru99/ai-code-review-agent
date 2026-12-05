import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { getSession } from "@/lib/auth";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const themeBoot = `try{var t=localStorage.getItem("theme");if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark")}}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"),
  title: {
    default: "Codewarden — AI Code Review & Auto-Fix Agent",
    template: "%s · Codewarden",
  },
  description:
    "Paste a snippet. Codewarden flags secrets, loose types, empty catches, leftover TODOs, and long functions, then writes a unified diff you can accept or reject. Nothing is executed.",
  openGraph: {
    title: "Codewarden — AI Code Review & Auto-Fix Agent",
    description: "A deterministic review desk with a job queue ready for a future model.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
      </head>
      <body className="antialiased">
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <SiteHeader session={session} />
        <main id="content">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
