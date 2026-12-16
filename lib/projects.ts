export interface Project {
  id: string;
  slug: string;
  title: string;
  description: string;
  /** Short enough to follow a comma: "chat-viewer, WhatsApp Chat Viewer". */
  note: string;
  longDescription: string;
  image: string;
  screenshots: string[];
  highlights: { title: string; description: string }[];
  tags: string[];
  category: "open-source" | "e-commerce" | "web" | "saas";
  liveUrl?: string;
  githubUrl?: string;
  featured: boolean;
  date: string;
  /** Public stars, used only to match the order on cuft.dev. */
  stars: number;
}

interface Repo {
  name: string;
  description: string;
  stars: number;
  language: string | null;
  date: string;
  liveUrl?: string;
}

/** Public repositories on github.com/itsvarp, newest data from the GitHub API. */
const repos: Repo[] = [
  {
    name: "chat-viewer",
    description: "WhatsApp Chat Viewer",
    stars: 1,
    language: "TypeScript",
    date: "2026-11-05",
  },
  {
    name: "clipboard-history",
    description: "Hyprland Clipboard History (1.1.0)",
    stars: 1,
    language: "Rust",
    date: "2026-10-25",
  },
  {
    name: "draw-whiteboard",
    description: "",
    stars: 1,
    language: "TypeScript",
    date: "2026-11-05",
  },
  {
    name: "markdown-viewer",
    description: "",
    stars: 1,
    language: "TypeScript",
    date: "2026-11-05",
  },
  {
    name: "Omasnitch",
    description: "Application firewall and network activity monitor for Omarchy.",
    stars: 1,
    language: "QML",
    date: "2026-10-25",
    liveUrl: "https://plugins.omarchy.org/plugin.html?id=vesp.omasnitch",
  },
  {
    name: "omnark-engine",
    description: "Omnark Container Management",
    stars: 1,
    language: "C++",
    date: "2026-11-07",
  },
  {
    name: "onepage-website",
    description: "",
    stars: 1,
    language: "TypeScript",
    date: "2026-11-05",
  },
  {
    name: "openwatch",
    description: "",
    stars: 1,
    language: "JavaScript",
    date: "2026-11-04",
  },
  {
    name: "hypr-connect",
    description: "Hypr Connect",
    stars: 0,
    language: "Rust",
    date: "2026-11-07",
  },
  {
    name: "omarchy-config",
    description:
      "Shareable Omarchy desktop configuration with a one-command installer and an exact undo.",
    stars: 0,
    language: "Shell",
    date: "2026-12-04",
  },
  {
    name: "repodrop",
    description:
      "Download GitHub repositories directly from your terminal. No Git, no URLs, no command prefixes.",
    stars: 0,
    language: "Rust",
    date: "2026-12-16",
  },
  {
    name: "taggle",
    description: "",
    stars: 0,
    language: "Rust",
    date: "2026-11-12",
  },
  {
    name: "varp",
    description: "varp.dev",
    stars: 0,
    language: "TypeScript",
    date: "2026-11-08",
  },
  {
    name: "vaultenc",
    description: "Vaultenc",
    stars: 0,
    language: "TypeScript",
    date: "2026-11-08",
  },
];

function noteOf(description: string): string {
  return description.replace(/\.$/, "");
}

export const projects: Project[] = repos.map((repo) => ({
  id: repo.name.toLowerCase(),
  slug: repo.name.toLowerCase(),
  title: repo.name,
  description: repo.description,
  note: noteOf(repo.description),
  longDescription: "",
  image: "",
  screenshots: [],
  highlights: [],
  tags: repo.language ? [repo.language] : [],
  category: "open-source",
  liveUrl: repo.liveUrl,
  githubUrl: `https://github.com/itsvarp/${repo.name}`,
  featured: false,
  date: repo.date,
  stars: repo.stars,
}));

function byAttention(list: Project[]): Project[] {
  return [...list].sort((a, b) => b.stars - a.stars || a.title.localeCompare(b.title));
}

/** The six projects cuft.dev shows on the home page. */
export function featuredProjects(): Project[] {
  const ranked = byAttention(projects);
  const described = ranked.filter((project) => project.description);
  const source = described.length >= 4 ? described : ranked;
  return source.slice(0, 6);
}

for (const project of featuredProjects()) project.featured = true;

export function getProjectBySlug(slug: string): Project | undefined {
  return projects.find((project) => project.slug === slug);
}

export function getAllProjects(): Project[] {
  return [...projects].sort((a, b) => {
    const byDate = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (byDate !== 0) return byDate;
    return a.title.localeCompare(b.title);
  });
}
