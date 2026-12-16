import { PageTitle } from "@/components/page-title";
import type { Metadata } from "next";
import { SITE_NAME, SITE_URL, baseOpenGraph, baseTwitter } from "@/lib/site";
import { WorkList } from "./work-list";
import { PageTransition } from "@/components/transitions";

const TITLE = "Work";
const DESCRIPTION =
  "Where Varp has worked: Weond, OMNIVEEN, BK Law, and DF Advertising agency.";
const PAGE_URL = `${SITE_URL}/work`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: {
    ...baseOpenGraph,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
    url: PAGE_URL,
  },
  twitter: {
    ...baseTwitter,
    title: `${TITLE} | ${SITE_NAME}`,
    description: DESCRIPTION,
  },
  alternates: {
    canonical: PAGE_URL,
  },
};

export default function Work() {
  return (
    <PageTransition>
      <PageTitle title="Work" description="Where I have worked." />
      <WorkList />
    </PageTransition>
  );
}
