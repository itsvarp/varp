import { useEffect, useState } from "react";
import "./App.css";
import PixelHeader from "./PixelHeader";
import Dock from "./Dock";
import { findPost } from "./data/blog";
import { playDeepClick } from "./lib/sound";
import AndPage from "./pages/AndPage";
import BlogPage from "./pages/BlogPage";
import CraftPage from "./pages/CraftPage";
import HomePage from "./pages/HomePage";

const year = new Date().getFullYear();

type Crumb = {
  href: string;
  label: string;
};

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith("/")) {
    return pathname.slice(0, -1);
  }
  return pathname || "/";
}

function resolveRoute(pathname: string): string {
  const normalized = normalizePath(pathname);

  if (
    normalized === "/" ||
    normalized === "/craft" ||
    normalized === "/blog" ||
    normalized === "/and"
  ) {
    return normalized;
  }

  if (normalized.startsWith("/blog/")) {
    const slug = normalized.slice("/blog/".length);
    if (slug && findPost(slug)) {
      return normalized;
    }
  }

  return "/";
}

function crumbsFor(path: string): Crumb[] {
  const items: Crumb[] = [{ href: "/", label: "varp" }];

  if (path === "/craft") {
    items.push({ href: "/craft", label: "craft" });
  } else if (path === "/and") {
    items.push({ href: "/and", label: "and" });
  } else if (path === "/blog" || path.startsWith("/blog/")) {
    items.push({ href: "/blog", label: "blog" });
    if (path.startsWith("/blog/")) {
      const post = findPost(path.slice("/blog/".length));
      if (post) items.push({ href: path, label: post.title });
    }
  }

  return items;
}

function Footer() {
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText("hello@varp.dev");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <footer className="page site-footer">
      <p>© {year} Varp</p>
      <p className="footer-hint">
        Press <kbd>/</kbd> to open the dock
      </p>
      <p className="footer-links">
        <a href="mailto:hello@varp.dev">Email</a>
        <button type="button" onClick={() => void copyEmail()}>
          {copied ? "Copied" : "Copy"}
        </button>
      </p>
    </footer>
  );
}

function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      className="to-top"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path
          d="M8 12.5V3.5M4.5 7 8 3.5 11.5 7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}

function App() {
  const [path, setPath] = useState(() =>
    resolveRoute(window.location.pathname),
  );

  useEffect(() => {
    if (normalizePath(window.location.pathname) !== path) {
      window.history.replaceState({}, "", path);
    }
  }, [path]);

  useEffect(() => {
    const onPopState = () => {
      const current = normalizePath(window.location.pathname);
      const resolved = resolveRoute(current);
      if (current !== resolved) {
        window.history.replaceState({}, "", resolved);
      }
      setPath(resolved);
    };
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target as Element | null;
      if (target?.closest('a, button, [role="button"]')) {
        playDeepClick();
      }
    };
    window.addEventListener("popstate", onPopState);
    window.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("pointerdown", onPointerDown);
    };
  }, []);

  function navigate(to: string) {
    const target = resolveRoute(to);
    if (target === path) {
      window.scrollTo({ top: 0 });
      return;
    }
    window.history.pushState({}, "", target);
    setPath(target);
    window.scrollTo({ top: 0 });
  }

  const blogSlug = path.startsWith("/blog/")
    ? path.slice("/blog/".length)
    : undefined;
  const crumbs = crumbsFor(path);

  function renderContent() {
    if (path === "/craft") return <CraftPage />;
    if (path === "/blog" || blogSlug) {
      return <BlogPage slug={blogSlug} onNavigate={navigate} />;
    }
    if (path === "/and") return <AndPage />;
    return <HomePage onNavigate={navigate} />;
  }

  return (
    <>
      <div className="shell">
        {path === "/" ? <PixelHeader /> : null}
        <header className="page site-header">
          <nav aria-label="Breadcrumb">
            <ol className="crumbs">
              {crumbs.map((crumb, index) => {
                const current = index === crumbs.length - 1;
                return (
                  <li key={crumb.href}>
                    {index > 0 ? <span className="crumb-sep">/</span> : null}
                    {current ? (
                      <span className="crumb-current">{crumb.label}</span>
                    ) : (
                      <a
                        href={crumb.href}
                        onClick={(event) => {
                          event.preventDefault();
                          navigate(crumb.href);
                        }}
                      >
                        {crumb.label}
                      </a>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </header>

        <div className="view" key={path}>
          {renderContent()}
        </div>
        <Footer />
      </div>
      <Dock onNavigate={navigate} />
      <BackToTop />
    </>
  );
}

export default App;
