import { useEffect, useState } from "react";
import "./App.css";
import Activity from "./Activity";
import AsciiBackground from "./AsciiBackground";
import DiscordActivity from "./DiscordActivity";
import { ArrowIcon, GitHubIcon, XIcon } from "./icons";
import { findPost } from "./data/blog";
import { playDeepClick } from "./lib/sound";
import AndPage from "./pages/AndPage";
import BlogPage from "./pages/BlogPage";
import CraftPage from "./pages/CraftPage";

type ExperienceItem = {
  role: string;
  company: string;
  logo: "weond" | "omniveen" | "bklaw" | "df";
  mark: string;
  description: string;
  url?: string;
};

const experience: ExperienceItem[] = [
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

const navItems = [
  { path: "/", label: "~/*" },
  { path: "/craft", label: "/craft" },
  { path: "/blog", label: "/blog" },
  { path: "/and", label: "/and" },
];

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

function Role({ item }: { item: ExperienceItem }) {
  const company = (
    <>
      <span className={`logo logo-${item.logo}`} aria-hidden="true">
        {item.mark}
      </span>
      <span className="company-name">{item.company}</span>
    </>
  );

  return (
    <>
      <p className="role-head">
        <span className="role-name">{item.role}</span>
        <span className="role-at">at</span>
        {item.url ? (
          <a
            className="company"
            href={item.url}
            target="_blank"
            rel="noreferrer"
          >
            {company}
            <ArrowIcon className="arrow" />
          </a>
        ) : (
          <span className="company company-static">{company}</span>
        )}
      </p>
      <p className="role-desc">{item.description}</p>
    </>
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
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as Element | null;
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
    if (target === path) return;
    window.history.pushState({}, "", target);
    setPath(target);
    window.scrollTo({ top: 0 });
  }

  const blogSlug = path.startsWith("/blog/")
    ? path.slice("/blog/".length)
    : undefined;

  function renderContent() {
    if (path === "/craft") {
      return <CraftPage />;
    }

    if (path === "/blog" || blogSlug) {
      return <BlogPage slug={blogSlug} onNavigate={navigate} />;
    }

    if (path === "/and") {
      return <AndPage />;
    }

    return (
      <>
        <p className="manifesto">
          i've always been drawn to the things hidden beneath the surface. the
          systems nobody sees, the protocols nobody questions, the quiet
          complexity behind a blinking cursor. at{" "}
          <a
            className="manifesto-company"
            href="https://weond.com"
            target="_blank"
            rel="noreferrer"
          >
            Weond
          </a>{" "}
          i turn that curiosity into products. to me, hacking was never about
          breaking things.
        </p>

        <section className="experience" aria-label="Experience">
          <ol className="roles">
            {experience.map((item) => (
              <li className="role" key={item.company}>
                <Role item={item} />
              </li>
            ))}
          </ol>
        </section>
      </>
    );
  }

  return (
    <>
      <AsciiBackground />
      <main className="stage">
        <div className="page">
          <section className="intro">
            <div className="intro-head">
              <a
                className="brand"
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate("/");
                }}
              >
                Varp
              </a>

              <div className="meta">
                <h1 className="title">Developer | Researcher</h1>

                <nav className="links" aria-label="Sosyal medya">
                  <a
                    href="https://github.com/itsvarp"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub: itsvarp"
                  >
                    <GitHubIcon className="icon" />
                    <span>itsvarp</span>
                  </a>

                  <a
                    href="https://x.com/whyvarp"
                    target="_blank"
                    rel="noreferrer"
                    aria-label="X: whyvarp"
                  >
                    <XIcon className="icon" />
                    <span>whyvarp</span>
                  </a>
                </nav>
              </div>
            </div>

            <nav className="route-nav" aria-label="Pages">
              {navItems.map((item) => {
                const isActive =
                  item.path === "/"
                    ? path === "/"
                    : path === item.path || path.startsWith(`${item.path}/`);
                return (
                  <a
                    key={item.path}
                    href={item.path}
                    className={`route-link${isActive ? " route-link-active" : ""}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.path);
                    }}
                  >
                    {item.label}
                  </a>
                );
              })}
            </nav>
          </section>

          <div className="page-body" key={path}>
            {renderContent()}
          </div>
        </div>
      </main>

      <div className="activity-stack">
        <DiscordActivity />
        <Activity />
      </div>
    </>
  );
}

export default App;
