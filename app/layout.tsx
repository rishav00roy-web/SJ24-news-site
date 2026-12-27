import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Figtree, Inter, Newsreader, Noto_Sans_Bengali, Noto_Serif_Bengali } from "next/font/google";
import "./globals.css";
import "./sj24.css";
import { MAKER_COMMENT } from "@/lib/sj24/maker";
import { AgentTools } from "@/components/sj24/client/agent-tools";

// Inter for interface text, Newsreader (a serif drawn for news) for headlines.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const newsreader = Newsreader({ subsets: ["latin"], variable: "--font-news", display: "swap" });
// Noto's Bengali-script fonts cover Assamese, including ৰ and ৱ. Not preloaded,
// so English readers don't download them.
const assamese = Noto_Sans_Bengali({ subsets: ["bengali"], variable: "--font-as", display: "swap", preload: false });
const assameseSerif = Noto_Serif_Bengali({
  subsets: ["bengali"],
  variable: "--font-as-news",
  display: "swap",
  preload: false,
});
// The newsroom screens still use Figtree.
const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL("https://sj24.in"),
  title: { default: "SATYAMEV JAYATE 24 | The truth is rising.", template: "%s | SJ24" },
  description: "News from Assam, the Northeast, India and the world, in Assamese and English.",
  // Every page points to its own address; story pages set theirs.
  alternates: { canonical: "./" },
  openGraph: {
    type: "website",
    siteName: "SATYAMEV JAYATE 24",
    images: [{ url: "/brand/sj24-share-v2.jpg", width: 1200, height: 630, alt: "SATYAMEV JAYATE 24" }],
  },
  twitter: { card: "summary_large_image", images: ["/brand/sj24-share-v2.jpg"] },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

// The site opens light. A reader who picked dark mode gets it back before the first paint, so it doesn't flash.
const themeScript = `${MAKER_COMMENT}try{var t=localStorage.getItem("sj24-theme");document.documentElement.dataset.theme=t==="dark"?"dark":"light"}catch(e){}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Set by middleware from ?lang=as, so screen readers and search engines get the right language.
  const lang = (await headers()).get("x-sj-lang") === "as" ? "as" : "en";
  return (
    <html
      lang={lang}
      className={`${inter.variable} ${newsreader.variable} ${assamese.variable} ${assameseSerif.variable} ${figtree.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}
        <AgentTools /></body>
    </html>
  );
}
