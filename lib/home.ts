/*
  Everything the home page lists, in the order it lists it.
  Lines read "Name, note". `peek` is shown beside the column on wide screens.
*/

import { featuredProjects } from "./projects";

export interface Line {
  name: string;
  note?: string;
  /** The Turkish version, where the line reads differently. */
  tr?: { name?: string; note?: string; href?: string };
  href: string;
  external?: boolean;
  when?: string;
  peek?: string;
  /** Live figure for the right-hand side. */
  tally?: TallyKey;
  made?: Line[];
}

export type TallyKey = string;

export interface Tally {
  kind: "downloads" | "stars";
  /** Exact count when it was fetched. */
  counted: number;
  /** ISO date the count was taken. */
  countedAt: string;
  /** Per day, for the estimate shown between builds. Zero for stars. */
  rate: number;
}

export const work: Line[] = [
  {
    name: "Weond, Inc.",
    note: "Co-Founder",
    href: "/work#weond",
  },
  {
    name: "OMNIVEEN",
    note: "Founder Developer",
    href: "/work#omniveen",
  },
  {
    name: "BK Law",
    note: "IT Support",
    href: "/work#bk-law",
  },
  {
    name: "DF Advertising agency",
    note: "Frontend Developer",
    href: "/work#df-advertising",
  },
];

export const software: Line[] = featuredProjects().map((project) => ({
  name: project.title,
  note: project.note || undefined,
  href: `/projects/${project.slug}`,
}));

export const elsewhere: Line[] = [
  {
    name: "GitHub",
    note: "@itsvarp",
    href: "https://github.com/itsvarp",
    external: true,
  },
  {
    name: "X",
    note: "@whyvarp",
    href: "https://x.com/whyvarp",
    external: true,
  },
];

export const EMAIL = "hello@varp.dev";
