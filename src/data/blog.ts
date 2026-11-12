import banditPost from "../content/blog/overthewire-bandit-first-7-levels.md?raw";

export type BlogPost = {
  slug: string;
  aliases?: string[];
  title: string;
  date: string;
  tags: string[];
  summary: string;
  content: string;
};

export const posts: BlogPost[] = [
  {
    slug: "overthewire-bandit-first-7-levels",
    aliases: ["overthewire-bandit-ilk-7-seviye"],
    title: "OverTheWire Bandit: First 7 Levels",
    date: "Jun 10, 2026",
    tags: ["Security", "Linux"],
    summary:
      "I solved the first 7 Bandit levels offstream, not in front of a camera — here are my notes. I'll do the rest live on stream, feel free to drop by.",
    content: banditPost,
  },
];

export function findPost(slug: string): BlogPost | undefined {
  return posts.find(
    (post) => post.slug === slug || post.aliases?.includes(slug),
  );
}
