import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { ContributionDay, Repo } from "./lib/github";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const RING = [
  "rgba(46, 160, 67, 0.22)",
  "rgba(46, 160, 67, 0.45)",
  "rgba(46, 160, 67, 0.68)",
  "rgba(46, 160, 67, 0.86)",
  "#2ea043",
];

const numberFormat = new Intl.NumberFormat("en-US");

function ringPath(index: number, count = 30): string {
  const radius = 37;
  const center = 40;
  const full = (Math.PI * 2) / count;
  const gap = full * 0.38;
  const start = -Math.PI / 2 + index * full + gap / 2;
  const end = start + full - gap;
  const x1 = center + radius * Math.cos(start);
  const y1 = center + radius * Math.sin(start);
  const x2 = center + radius * Math.cos(end);
  const y2 = center + radius * Math.sin(end);
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

function weeksOf(days: ContributionDay[]): (ContributionDay | null)[][] {
  if (days.length === 0) return [];
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const start = Date.parse(`${sorted[0].date}T00:00:00Z`);
  const end = Date.parse(`${sorted[sorted.length - 1].date}T00:00:00Z`);
  const byDate = new Map(sorted.map((day) => [day.date, day]));
  const cells: (ContributionDay | null)[] = Array(new Date(start).getUTCDay()).fill(null);
  for (let date = start; date <= end; date += 86_400_000) {
    cells.push(byDate.get(new Date(date).toISOString().slice(0, 10)) ?? null);
  }
  while (cells.length % 7) cells.push(null);
  const columns: (ContributionDay | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7) {
    columns.push(cells.slice(index, index + 7));
  }
  return columns;
}

export function Portrait({
  days,
  failed,
  onFail,
}: {
  days: ContributionDay[];
  failed: boolean;
  onFail: () => void;
}) {
  const recent = days.slice(-30);
  const total = recent.reduce((sum, day) => sum + day.count, 0);

  return (
    <div className="avatar-slot">
      <svg
        className="avatar-ring-svg"
        viewBox="0 0 80 80"
        aria-hidden="true"
        data-state={recent.length > 0 ? "ready" : "loading"}
      >
        {Array.from({ length: 30 }, (_, index) => (
          <path
            key={index}
            d={ringPath(index)}
            stroke={RING[recent[index]?.level ?? 0]}
          />
        ))}
      </svg>
      {total > 0 ? (
        <span className="avatar-tip">
          the ring is my last 30 days · {numberFormat.format(total)} contributions
        </span>
      ) : null}
      {failed ? (
        <span className="avatar avatar-fallback">V</span>
      ) : (
        <img
          className="avatar"
          src="https://github.com/itsvarp.png"
          alt=""
          width={64}
          height={64}
          onError={onFail}
        />
      )}
    </div>
  );
}

export function RepoList({ repos }: { repos: Repo[] }) {
  return (
    <ul className="line-list">
      {repos.map((repo) => (
        <li key={repo.name}>
          <a
            className="line"
            href={repo.url}
            target="_blank"
            rel="noreferrer"
          >
            <span className="line-main">{repo.name}</span>
            {repo.description ? (
              <span className="line-meta">{repo.description}</span>
            ) : null}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ContributionGraph({ days }: { days: ContributionDay[] }) {
  const tooltipId = useId();
  const activeCell = useRef<{ day: ContributionDay; target: HTMLElement } | null>(null);
  const [focusedDate, setFocusedDate] = useState<string | null>(null);
  const [tooltip, setTooltip] = useState<{ day: ContributionDay; left: number; top: number } | null>(null);
  const weeks = weeksOf(days);

  function hideDay() {
    activeCell.current = null;
    setTooltip(null);
  }

  function updateTooltip() {
    const active = activeCell.current;
    if (!active) return;
    const rect = active.target.getBoundingClientRect();
    const clip = active.target.closest(".contrib-scroll")!.getBoundingClientRect();
    if (rect.right <= clip.left || rect.left >= clip.right || rect.bottom <= 0 || rect.top >= window.innerHeight) {
      setTooltip(null);
      return;
    }
    setTooltip({
      day: active.day,
      left: Math.max(8, Math.min(window.innerWidth - 248, rect.left + rect.width / 2 - 120)),
      top: rect.top >= 64 ? rect.top - 60 : rect.bottom + 8,
    });
  }

  useEffect(() => {
    window.addEventListener("scroll", updateTooltip, true);
    window.addEventListener("resize", updateTooltip);
    return () => {
      window.removeEventListener("scroll", updateTooltip, true);
      window.removeEventListener("resize", updateTooltip);
    };
  }, []);

  function showDay(day: ContributionDay, target: HTMLElement) {
    activeCell.current = { day, target };
    updateTooltip();
  }
  const labels = new Map<number, string>();
  let previous = -4;
  weeks.forEach((week, index) => {
    const first = week.find((day) => day?.date.slice(8) === "01");
    if (!first || index - previous < 4) return;
    previous = index;
    labels.set(index, MONTHS[Number(first.date.slice(5, 7)) - 1] ?? "");
  });

  return (
    <div
      className="contrib-scroll"
      tabIndex={0}
      role="region"
      aria-label="Contribution calendar, scroll horizontally on small screens"
    >
      <div className="contrib">
      <div
        className="contrib-months"
        style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
      >
        {weeks.map((week, index) => (
          <span key={week[0]?.date ?? index}>{labels.get(index) ?? ""}</span>
        ))}
      </div>
      <div className="contrib-body">
        <div className="contrib-days" aria-hidden="true">
          <span />
          <span>Mon</span>
          <span />
          <span>Wed</span>
          <span />
          <span>Fri</span>
          <span />
        </div>
        <div
          className="contrib-grid"
          role="group"
          aria-label="Daily contributions. Use arrow keys to explore days."
        >
          {weeks.map((week, index) => (
            <div className="contrib-week" key={index}>
              {week.map((day, weekday) => day ? (
                <button
                  type="button"
                  key={day.date}
                  className={`contrib-cell contrib-cell-${day.level}`}
                  tabIndex={day.date === (focusedDate ?? days[days.length - 1]?.date) ? 0 : -1}
                  aria-label={`${numberFormat.format(day.count)} contributions on ${day.date}`}
                  aria-describedby={tooltip?.day.date === day.date ? tooltipId : undefined}
                  onMouseEnter={(event) => showDay(day, event.currentTarget)}
                  onMouseLeave={hideDay}
                  onFocus={(event) => {
                    setFocusedDate(day.date);
                    showDay(day, event.currentTarget);
                  }}
                  onBlur={hideDay}
                  onClick={(event) => showDay(day, event.currentTarget)}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") { hideDay(); return; }
                    const offsets: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 };
                    const offset = offsets[event.key];
                    if (offset === undefined && event.key !== "Home" && event.key !== "End") return;
                    event.preventDefault();
                    const cells = Array.from(event.currentTarget.closest(".contrib-grid")!.querySelectorAll("button"));
                    const index = cells.indexOf(event.currentTarget);
                    const next = event.key === "Home" ? 0 : event.key === "End" ? cells.length - 1 : index + offset;
                    cells[Math.max(0, Math.min(cells.length - 1, next))]?.focus();
                  }}
                />
              ) : <span className="contrib-cell contrib-cell-empty" key={`empty-${weekday}`} />)}
            </div>
          ))}
        </div>
      </div>
      <div className="contrib-legend" aria-hidden="true">
        <span>Less</span>{[0, 1, 2, 3, 4].map((level) => <span key={level} className={`contrib-cell contrib-cell-${level}`} />)}<span>More</span>
      </div>
      </div>
      {tooltip ? createPortal(
        <div id={tooltipId} className="contrib-tooltip" role="tooltip"
          style={{ left: tooltip.left, top: tooltip.top }}>
          <strong>{numberFormat.format(tooltip.day.count)} {tooltip.day.count === 1 ? "contribution" : "contributions"}</strong>
          <span>{new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${tooltip.day.date}T00:00:00Z`))}</span>
        </div>, document.body,
      ) : null}
    </div>
  );
}

