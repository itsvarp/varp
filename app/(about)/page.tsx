import type { Metadata } from "next";
import { getAllBlogPostsList } from "@/app/db/blog";
import { Home, type Dated } from "@/components/home/home";
import {
  FEED_URL,
  PERSON_ID,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
  WEBSITE_ID,
  baseOpenGraph,
  baseTwitter,
  jsonLd,
} from "@/lib/site";
import { PageTransition } from "@/components/transitions";

export const metadata: Metadata = {
  title: { absolute: SITE_NAME },
  description: SITE_DESCRIPTION,
  openGraph: {
    ...baseOpenGraph,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    url: SITE_URL,
  },
  twitter: {
    ...baseTwitter,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  alternates: {
    canonical: SITE_URL,
    types: {
      "application/rss+xml": FEED_URL,
    },
  },
};

export const dynamic = "force-static";

/* The site and the profile it is. The Person itself lives in the layout. */
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE_URL,
      name: SITE_NAME,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": PERSON_ID },
    },
    {
      "@type": "ProfilePage",
      "@id": `${SITE_URL}/#profile`,
      url: SITE_URL,
      name: SITE_NAME,
      isPartOf: { "@id": WEBSITE_ID },
      mainEntity: { "@id": PERSON_ID },
    },
  ],
};

export default async function HomePage() {
  const posts = await getAllBlogPostsList();

  const writing: Dated[] = posts.map((post) => ({
    title: post.metadata.title,
    href: `/blog/${post.slug}`,
    date: post.metadata.publishedAt,
  }));

  return (
    <>
      <PageTransition>
        <Home writing={writing} />
      </PageTransition>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }}
      />
    </>
  );
}
