import { useEffect } from "react";
import { findPost, posts } from "../data/blog";
import { formatPostDate, readingTime } from "../lib/format";
import { renderMarkdown } from "../lib/markdown";
import { SectionLabel } from "../SectionLabel";

type BlogPageProps = {
  slug?: string;
  onNavigate: (path: string) => void;
};

export function WritingList({
  onNavigate,
  limit,
}: {
  onNavigate: (path: string) => void;
  limit?: number;
}) {
  const visible = typeof limit === "number" ? posts.slice(0, limit) : posts;

  return (
    <ol className="writing-list">
      {visible.map((post) => {
        const href = `/blog/${post.slug}`;
        return (
          <li key={post.slug}>
            <a
              className="line"
              href={href}
              onClick={(event) => {
                event.preventDefault();
                onNavigate(href);
              }}
            >
              <span className="line-main">{post.title}</span>
              <time className="line-meta">{formatPostDate(post.date)}</time>
            </a>
          </li>
        );
      })}
    </ol>
  );
}

export default function BlogPage({ slug, onNavigate }: BlogPageProps) {
  const post = slug ? findPost(slug) : undefined;

  useEffect(() => {
    if (slug && !post) {
      onNavigate("/");
    }
  }, [slug, post, onNavigate]);

  if (slug) {
    if (!post) return null;

    return (
      <article className="page subpage" aria-label={post.title}>
        <p className="article-meta">
          <time>{formatPostDate(post.date)}</time>
          <span>{readingTime(post.content)}</span>
        </p>
        <div className="md-body">{renderMarkdown(post.content)}</div>
      </article>
    );
  }

  return (
    <section className="page subpage" aria-label="Blog">
      <SectionLabel title="writing" count={posts.length} />
      <WritingList onNavigate={onNavigate} />
    </section>
  );
}
