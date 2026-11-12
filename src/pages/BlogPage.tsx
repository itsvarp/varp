import { findPost, posts } from "../data/blog";
import { ArrowIcon } from "../icons";
import { renderMarkdown } from "../lib/markdown";

type BlogPageProps = {
  slug?: string;
  onNavigate: (path: string) => void;
};

export default function BlogPage({ slug, onNavigate }: BlogPageProps) {
  if (slug) {
    const post = findPost(slug);

    if (!post) {
      return (
        <section className="section" aria-label="Blog">
          <a
            className="back-link"
            href="/blog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/blog");
            }}
          >
            ← /blog
          </a>
          <p className="empty-note">post not found.</p>
        </section>
      );
    }

    return (
      <article className="blog-article" aria-label={post.title}>
        <div className="blog-article-bar">
          <a
            className="back-link"
            href="/blog"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/blog");
            }}
          >
            ← /blog
          </a>
          <span className="blog-meta">
            <time>{post.date}</time>
            <span>·</span>
            <span>{post.tags.join(" / ")}</span>
          </span>
        </div>

        <div className="md-body">{renderMarkdown(post.content)}</div>
      </article>
    );
  }

  return (
    <section className="section" aria-label="Blog">
      <ol className="blog-list">
        {posts.map((post) => {
          const href = `/blog/${post.slug}`;
          return (
            <li className="blog-item" key={post.slug}>
              <a
                className="blog-link"
                href={href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(href);
                }}
              >
                <span className="blog-meta">
                  <time>{post.date}</time>
                  <span>·</span>
                  <span>{post.tags.join(" / ")}</span>
                </span>
                <span className="blog-title-row">
                  <span className="blog-title">{post.title}</span>
                  <ArrowIcon className="arrow" />
                </span>
                <span className="blog-summary">{post.summary}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
