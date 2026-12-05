import { useEffect, useId, useMemo, useRef, useState } from "react";
import { posts } from "./data/blog";
import { GitHubIcon, MailIcon, SearchIcon } from "./icons";

type Command = {
  id: string;
  label: string;
  hint: string;
  href: string;
};

type DockProps = {
  onNavigate: (path: string) => void;
};

function runCommand(href: string, onNavigate: (path: string) => void) {
  if (href.startsWith("mailto:")) {
    window.location.href = href;
    return;
  }
  if (href.startsWith("http")) {
    window.open(href, "_blank", "noopener,noreferrer");
    return;
  }
  onNavigate(href);
}

export default function Dock({ onNavigate }: DockProps) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const commands = useMemo<Command[]>(
    () => [
      { id: "home", label: "Home", hint: "page", href: "/" },
      { id: "craft", label: "Craft", hint: "page", href: "/craft" },
      { id: "blog", label: "Blog", hint: "page", href: "/blog" },
      { id: "contact", label: "Contact", hint: "page", href: "/and" },
      ...posts.map((post) => ({
        id: post.slug,
        label: post.title,
        hint: "post",
        href: `/blog/${post.slug}`,
      })),
      {
        id: "github",
        label: "GitHub",
        hint: "link",
        href: "https://github.com/itsvarp",
      },
      { id: "x", label: "X", hint: "link", href: "https://x.com/whyvarp" },
      {
        id: "email",
        label: "Email",
        hint: "link",
        href: "mailto:hello@varp.dev",
      },
    ],
    [],
  );

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter(
      (command) =>
        command.label.toLowerCase().includes(needle) ||
        command.hint.includes(needle),
    );
  }, [commands, query]);

  const selected =
    results.length === 0 ? 0 : Math.min(active, results.length - 1);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      event.preventDefault();
      inputRef.current?.focus();
      setOpen(true);
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  function choose(command: Command | undefined) {
    if (!command) return;
    setOpen(false);
    setQuery("");
    inputRef.current?.blur();
    runCommand(command.href, onNavigate);
  }

  return (
    <div
      className="dock"
      ref={rootRef}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      {open && results.length > 0 ? (
        <ul className="dock-menu" id={listId} role="listbox">
          {results.map((command, index) => (
            <li key={command.id} role="presentation">
              <button
                type="button"
                role="option"
                aria-selected={index === selected}
                className="dock-item"
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => {
                  event.preventDefault();
                  choose(command);
                }}
              >
                <span>{command.label}</span>
                <span className="dock-hint">{command.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {open && results.length === 0 ? (
        <p className="dock-empty">Nothing matches</p>
      ) : null}

      <div className="dock-bar">
        <SearchIcon className="dock-search" />
        <input
          ref={inputRef}
          className="dock-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Jump to a page, post, or action"
          placeholder="Jump to a page"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActive((current) =>
                results.length === 0 ? 0 : (current + 1) % results.length,
              );
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              setActive((current) =>
                results.length === 0
                  ? 0
                  : (current - 1 + results.length) % results.length,
              );
            } else if (event.key === "Enter") {
              event.preventDefault();
              choose(results[selected]);
            } else if (event.key === "Escape") {
              event.preventDefault();
              if (query) {
                setQuery("");
                setActive(0);
              } else {
                setOpen(false);
                inputRef.current?.blur();
              }
            }
          }}
        />
        <a
          className="dock-action"
          href="mailto:hello@varp.dev"
          aria-label="Say hi"
        >
          <MailIcon />
        </a>
        <a
          className="dock-action"
          href="https://github.com/itsvarp"
          target="_blank"
          rel="noreferrer"
          aria-label="GitHub"
        >
          <GitHubIcon />
        </a>
      </div>
    </div>
  );
}
