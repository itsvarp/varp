"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Line, Tally, TallyKey } from "@/lib/home";
import { elsewhere, software, work } from "@/lib/home";
import { SITE_NAME } from "@/lib/site";
import { Cetele } from "./head";
import { Bio } from "./bio";
import { Contributions } from "./contributions";
import { COPY, LOCALE, localize, type Copy, type Lang } from "./copy";
import { SharedTitle } from "@/components/shared-title";
import { FORWARD } from "@/components/transitions";

export interface Dated {
  title: string;
  href: string;
  date: string;
}

interface HomeProps {
  writing: Dated[];
  tallies?: Partial<Record<TallyKey, Tally>>;
}

/* ── Visits ───────────────────────────────────────────────────────────────
   The inline script in <head> counts sessions before paint. Here we only
   read what it wrote: how many visits, and when the previous one was. */

interface Visit {
  count: number;
  previous: number | null;
  firstOfSession: boolean;
}

function useVisit(): Visit | null {
  const [visit, setVisit] = useState<Visit | null>(null);

  useEffect(() => {
    try {
      const count = Number(localStorage.getItem("od:visits") ?? "1") || 1;
      const previous = Number(sessionStorage.getItem("od:prev")) || null;
      const firstOfSession = !document.documentElement.hasAttribute("data-seen");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- storage is only readable in the browser, after hydration
      setVisit({ count, previous, firstOfSession });
    } catch {
      setVisit({ count: 1, previous: null, firstOfSession: false });
    }

    // Once the page has assembled itself, it doesn't do it again this session.
    const timer = window.setTimeout(() => {
      document.documentElement.dataset.seen = "";
    }, 1600);
    return () => window.clearTimeout(timer);
  }, []);

  return visit;
}

/* ── Figures ──────────────────────────────────────────────────────────────
   Counted when the site was built. Downloads keep climbing between builds,
   so the figure shown adds an estimate from last week's pace. */

function TallyFigure({ tally, lang, copy }: { tally: Tally; lang: Lang; copy: Copy }) {
  const locale = LOCALE[lang];
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const whole = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const [shown, setShown] = useState(tally.counted);

  useEffect(() => {
    if (!tally.rate) return;
    const since = (Date.now() - Date.parse(tally.countedAt)) / 86400000;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the estimate depends on the reader's clock, not the build's
    setShown(Math.round(tally.counted + Math.max(0, since) * tally.rate));
  }, [tally]);

  const noun = tally.kind === "downloads" ? copy.downloads : copy.stars;
  const counted = whole.format(tally.counted);
  const date = day.format(Date.parse(tally.countedAt));
  const title =
    tally.kind === "downloads" ? copy.downloadsTitle(counted, date) : copy.starsTitle(counted, date);

  return (
    <span
      className="when inline-flex items-center gap-1.5"
      role="img"
      aria-label={copy.about(compact.format(shown), noun)}
      title={title}
    >
      <svg
        width="9"
        height="9"
        viewBox="0 0 10 10"
        aria-hidden="true"
        className="opacity-70"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {tally.kind === "downloads" ? (
          <path d="M5 1.25v7M2.25 5.75 5 8.5l2.75-2.75" />
        ) : (
          <path d="m5 1.2 1.15 2.4 2.6.35-1.9 1.8.47 2.6L5 7.1 2.68 8.35l.47-2.6-1.9-1.8 2.6-.35L5 1.2Z" />
        )}
      </svg>
      {compact.format(shown)}
    </span>
  );
}

/* ── Lines ─────────────────────────────────────────────────────────────── */

interface RowProps {
  line: Line;
  /** The line's name is the title of the page it opens, so the two travel as one. */
  shared?: boolean;
  tallies?: Partial<Record<TallyKey, Tally>>;
  when?: React.ReactNode;
  onPeek: Peek;
  lang: Lang;
}

type Peek = (src: string | null, row: HTMLElement) => void;

function RowLabel({ line, shared }: { line: Line; shared: boolean }) {
  return (
    <>
      {shared ? (
        <SharedTitle href={line.href}>
          <span className="name">{line.name}</span>
        </SharedTitle>
      ) : (
        <span className="name">{line.name}</span>
      )}
      {line.note && (
        <>
          <span className="comma">, </span>
          <span className="note">{line.note}</span>
        </>
      )}
    </>
  );
}

function Row({ line: source, shared, tallies, when, onPeek, lang }: RowProps) {
  const copy = COPY[lang];
  const line = localize(source, lang, copy);
  const travels = !line.external && (shared || line.href.startsWith("/projects/"));
  const tally = line.tally ? tallies?.[line.tally] : undefined;
  const right =
    when ??
    (tally ? (
      <TallyFigure tally={tally} lang={lang} copy={copy} />
    ) : line.when ? (
      <span className="when">{line.when}</span>
    ) : null);

  const label = <RowLabel line={line} shared={travels} />;

  return (
    <li>
      <div
        className="row"
        onMouseEnter={(event) => onPeek(line.peek ?? null, event.currentTarget)}
        onFocus={(event) => onPeek(line.peek ?? null, event.currentTarget)}
      >
        {line.external ? (
          <a href={line.href} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        ) : (
          <Link href={line.href} transitionTypes={FORWARD}>
            {label}
          </Link>
        )}
        {right}
      </div>
      {line.made && (
        <ul className="tree">
          {line.made.map((child) => (
            <Row key={child.name} line={child} tallies={tallies} onPeek={onPeek} lang={lang} />
          ))}
        </ul>
      )}
    </li>
  );
}

/* ── Sections ──────────────────────────────────────────────────────────── */

/** When each beat of the first-visit wave starts. Gaps shrink: 110, 110, 80, 60, 40, 30. */
const AT = {
  head: 0,
  bio: 110,
  work: 220,
  software: 300,
  writing: 360,
  notes: 400,
  elsewhere: 430,
} as const;

function at(ms: number) {
  return { "--at": `${ms}ms` } as React.CSSProperties;
}

function Section({
  id,
  label,
  href,
  children,
}: {
  id: keyof typeof AT;
  label: string;
  href?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className="home-section"
      data-section={id}
      data-label={label}
      data-in="fade"
      style={at(AT[id])}
    >
      <h2>
        {href ? (
          <Link href={href} className="transition-colors hover:text-ink" transitionTypes={FORWARD}>
            {label}
          </Link>
        ) : (
          label
        )}
      </h2>
      <ul>{children}</ul>
    </section>
  );
}

function DatedWhen({ date, previous, lang }: { date: string; previous: number | null; lang: Lang }) {
  const isNew = previous !== null && Date.parse(date) > previous;
  const monthYear = new Intl.DateTimeFormat(LOCALE[lang], { month: "short", year: "numeric" });
  return (
    <span
      className="when"
      data-new={isNew ? "" : undefined}
      title={isNew ? COPY[lang].newSince : undefined}
    >
      {monthYear.format(new Date(`${date.slice(0, 10)}T12:00:00`))}
    </span>
  );
}

const peekImages = [...work, ...software]
  .flatMap((line) => [line, ...(line.made ?? [])])
  .map((line) => line.peek)
  .filter((src): src is string => Boolean(src));

interface PeekState {
  src: string | null;
  y: number;
  glide: boolean;
}

/*
  The preview follows the line under the pointer. Appearing, it fades in
  place; moving from one previewed line to the next, it glides.
*/
function usePeek() {
  const sections = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const preloaded = useRef(false);
  const [peek, setPeek] = useState<PeekState>({ src: null, y: 0, glide: false });

  const show: Peek = useCallback((src, row) => {
    setPeek((previous) => {
      if (!src) return { ...previous, src: null, glide: false };
      const box = sections.current?.getBoundingClientRect();
      const height = stage.current?.offsetHeight ?? 0;
      if (!box) return previous;
      const top = row.getBoundingClientRect().top - box.top;
      const y = Math.round(Math.min(Math.max(0, top), box.height - height));
      return { src, y, glide: previous.src !== null };
    });
  }, []);

  // Fetch the previews the first time the pointer comes near, not on load.
  const warm = useCallback(() => {
    if (preloaded.current) return;
    preloaded.current = true;
    for (const src of peekImages) new Image().src = src;
  }, []);

  const hide = useCallback(
    () => setPeek((previous) => ({ ...previous, src: null, glide: false })),
    []
  );

  return { peek, show, hide, warm, sections, stage };
}

export function Home({ writing, tallies }: HomeProps) {
  const visit = useVisit();
  const { peek, show: setPeek, hide, warm, sections, stage } = usePeek();
  const previous = visit?.previous ?? null;
  const lang: Lang = "en";
  const copy = COPY.en;

  return (
    <>
      <header className="home-head" data-in="lead" style={at(AT.head)}>
        <h1 className="font-medium">{SITE_NAME}</h1>
        {visit && <Cetele visits={visit.count} fresh={visit.firstOfSession} copy={copy} />}
      </header>

      <div data-in="support" style={at(AT.bio)}>
        <Bio />
      </div>

      <div
        ref={sections}
        lang={lang}
        className="home-sections mt-16"
        data-i18n=""
        onMouseEnter={warm}
        onMouseLeave={hide}
      >
        <Section id="work" label={copy.work} href="/work">
          {work.map((line) => (
            <Row key={line.name} line={line} onPeek={setPeek} lang={lang} />
          ))}
        </Section>

        <Section id="software" label={copy.software} href="/projects">
          {software.map((line) => (
            <Row key={line.name} line={line} tallies={tallies} onPeek={setPeek} lang={lang} />
          ))}
        </Section>

        <Section id="writing" label={copy.writing} href="/blog">
          {writing.map((post) => (
            <Row
              key={post.href}
              line={{ name: post.title, href: post.href }}
              shared
              when={<DatedWhen date={post.date} previous={previous} lang={lang} />}
              onPeek={setPeek}
              lang={lang}
            />
          ))}
        </Section>

        <Section id="elsewhere" label={copy.elsewhere}>
          {elsewhere.map((line) => (
            <Row key={line.name} line={line} onPeek={setPeek} lang={lang} />
          ))}
          <Row
            line={{ name: "RSS", note: copy.rss, href: "/feed.xml", external: true }}
            onPeek={setPeek}
            lang={lang}
          />
        </Section>

        <Contributions />

        <div
          className="peek"
          data-on={peek.src ? "" : undefined}
          data-gliding={peek.glide ? "" : undefined}
          aria-hidden="true"
        >
          <div
            ref={stage}
            className="peek-stage outlined"
            style={{ "--y": `${peek.y}px` } as React.CSSProperties}
          >
            {peek.src && (
              // A plain img: the export is unoptimized, and the preview needs no layout box.
              // eslint-disable-next-line @next/next/no-img-element
              <img key={peek.src} src={peek.src} alt="" decoding="async" />
            )}
          </div>
        </div>
      </div>
    </>
  );
}
