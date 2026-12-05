export type ExperienceItem = {
  role: string;
  company: string;
  logo: "weond" | "omniveen" | "bklaw" | "df";
  mark: string;
  description: string;
  url?: string;
};

export const experience: ExperienceItem[] = [
  {
    role: "Co-Founder",
    company: "Weond, Inc.",
    logo: "weond",
    mark: "W",
    description: "Co-Founder and full-stack engineer",
    url: "https://weond.com",
  },
  {
    role: "Founder Developer",
    company: "OMNIVEEN",
    logo: "omniveen",
    mark: "O",
    description: "Team management and full-stack engineering",
    url: "https://omniveen.com",
  },
  {
    role: "IT Support",
    company: "BK Law",
    logo: "bklaw",
    mark: "BK",
    description: "IT operations and digital systems management",
    url: "https://avbulentkose.com",
  },
  {
    role: "Frontend Developer",
    company: "DF Advertising agency",
    logo: "df",
    mark: "DF",
    description: "Digital advertising management and corporate website designs",
    url: "https://derinfikirler.com.tr",
  },
];
