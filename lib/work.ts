/*
  Where I have worked, in the order cuft.dev lists it. Dates are not
  published there, so the lines do not invent any.
*/

/** A run of plain text, or a link inside a sentence. */
export type Segment = string | { text: string; href: string };

/** A sentence: plain text, or text with links, split into segments. */
export type Rich = string | Segment[];

export interface Job {
  id: string;
  company: string;
  role: string;
  period?: string;
  description: Rich;
  achievements: Rich[];
}

export const jobs: Job[] = [
  {
    id: "weond",
    company: "Weond, Inc.",
    role: "Co-Founder",
    description: [
      "Co-founder and full-stack engineer at ",
      { text: "Weond", href: "https://weond.com" },
      ".",
    ],
    achievements: [],
  },
  {
    id: "omniveen",
    company: "OMNIVEEN",
    role: "Founder Developer",
    description: [
      "Team management and full-stack engineering at ",
      { text: "OMNIVEEN", href: "https://omniveen.com" },
      ".",
    ],
    achievements: [],
  },
  {
    id: "bk-law",
    company: "BK Law",
    role: "IT Support",
    description: [
      "IT operations and digital systems management at ",
      { text: "BK Law", href: "https://avbulentkose.com" },
      ".",
    ],
    achievements: [],
  },
  {
    id: "df-advertising",
    company: "DF Advertising agency",
    role: "Frontend Developer",
    description: [
      "Digital advertising management and corporate website designs at ",
      { text: "DF Advertising agency", href: "https://derinfikirler.com.tr" },
      ".",
    ],
    achievements: [],
  },
];
