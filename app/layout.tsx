import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";
import "./globals.css";

import { Header } from "@/components/header";
import { Navigated } from "@/components/navigated";
import { elsewhere } from "@/lib/home";
import {
  AUTHOR,
  FEED_URL,
  PERSON_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  baseOpenGraph,
  baseTwitter,
  jsonLd,
} from "@/lib/site";

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

/*
  Runs before paint, so nothing on the page jumps once React arrives.
  - Counts visits: one per session. The home page cuts a notch for each.
  - Remembers when the previous visit was, to mark what's new since.
  - Marks a session as seen, so the home page only assembles itself once.
*/
const bootScript = `try{var d=document.documentElement,s=sessionStorage,l=localStorage;if(s.getItem("od:session")){d.dataset.seen=""}else{l.setItem("od:visits",String((+l.getItem("od:visits")||0)+1));s.setItem("od:prev",l.getItem("od:last")||"");l.setItem("od:last",String(Date.now()));s.setItem("od:session","1")}}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  referrer: "origin-when-cross-origin",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  authors: [{ name: AUTHOR, url: SITE_URL }],
  creator: AUTHOR,
  publisher: AUTHOR,
  openGraph: {
    ...baseOpenGraph,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    ...baseTwitter,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // No canonical here: it would be inherited by every page that forgets its own.
  alternates: {
    types: {
      "application/rss+xml": FEED_URL,
    },
  },
};

/* The only Person on the site. Pages point at it by @id. */
const personStructuredData = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": PERSON_ID,
  name: AUTHOR,
  url: SITE_URL,
  jobTitle: "Developer and Researcher",
  description: SITE_DESCRIPTION,
  worksFor: {
    "@type": "Organization",
    name: "Weond, Inc.",
    url: "https://weond.com",
  },
  sameAs: elsewhere.map((line) => line.href),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Both cuts are on the first screen: body at 400, the name at 500.
  preload("/fonts/jetbrains-mono-nerd-400.befb3ed3.woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  });
  preload("/fonts/jetbrains-mono-nerd-500.ea8a8f9f.woff2", {
    as: "font",
    type: "font/woff2",
    crossOrigin: "anonymous",
  });

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body className="bg-paper text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(personStructuredData) }}
        />
        <div className="site mx-auto w-full max-w-[800px] px-6 pb-20 pt-10 sm:pt-14">
          <Header />
          <main>{children}</main>
        </div>
        <Navigated />
      </body>
    </html>
  );
}
