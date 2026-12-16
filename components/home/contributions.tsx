"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
  The contribution calendar from cuft.dev, fed by the same public activity
  feed. It sits at the bottom of the home page.
*/

type ContributionDay = {
  date: string;
  count: number;
  level: number;
};

type ContributionResponse = {
  total?: { lastYear?: number };
  contributions?: ContributionDay[];
};

const CACHE_KEY = "varp:contributions:v1";
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const numberFormat = new Intl.NumberFormat("en-US");

let pending: Promise<ContributionResponse> | null = null;

function valid(value: unknown): value is ContributionResponse {
  if (!value || typeof value !== "object") return false;
  const data = value as ContributionResponse;
  return (
    Array.isArray(data.contributions) &&
    data.contributions.length <= 400 &&
    data.contributions.every(
      (day) =>
        day &&
        typeof day.date === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(day.date) &&
        Number.isFinite(Date.parse(day.date)) &&
        Number.isFinite(day.count) &&
        day.count >= 0 &&
        Number.isInteger(day.level) &&
        day.level >= 0 &&
        day.level <= 4
    ) &&
    (data.total?.lastYear === undefined ||
      (Number.isFinite(data.total.lastYear) && data.total.lastYear >= 0))
  );
}

function readCache(): ContributionResponse | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    const age = Date.now() - cached?.savedAt;
    return age >= 0 && age < CACHE_MAX_AGE && valid(cached?.data) ? cached.data : null;
  } catch {
    return null;
  }
}

function load(): Promise<ContributionResponse> {
  if (!pending) {
    pending = fetch("https://github-contributions-api.jogruber.de/v4/itsvarp?y=last")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load contributions");
        const data: unknown = await response.json();
        if (!valid(data)) throw new Error("Invalid contribution data");
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
        } catch {
          // Storage may be disabled; the fresh data can still render.
        }
        return data;
      })
      .catch((error: unknown) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}

function useContributions(): ContributionResponse | null {
  const [data, setData] = useState<ContributionResponse | null>(null);

  useEffect(() => {
    let live = true;
    const cached = readCache();
    if (cached) setData(cached);
    load()
      .then((next) => {
        if (live) setData(next);
      })
      .catch(() => {
        // Keep the last known year when the network is unavailable.
      });
    return () => {
      live = false;
    };
  }, []);

  return data;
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

function ContributionGraph({ days }: { days: ContributionDay[] }) {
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

  const lastDate = days[days.length - 1]?.date;

  return (
    <div
      className="contrib-scroll"
      tabIndex={0}
      role="region"
      aria-label="Contribution calendar"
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
          <div className="contrib-grid" role="group" aria-label="Daily contributions. Use arrow keys to explore days.">
            {weeks.map((week, index) => (
              <div className="contrib-week" key={index}>
                {week.map((day, weekday) =>
                  day ? (
                    <button
                      type="button"
                      key={day.date}
                      className={`contrib-cell contrib-cell-${day.level}`}
                      tabIndex={day.date === (focusedDate ?? lastDate) ? 0 : -1}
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
                        if (event.key === "Escape") {
                          hideDay();
                          return;
                        }
                        const offsets: Record<string, number> = {
                          ArrowUp: -1,
                          ArrowDown: 1,
                          ArrowLeft: -7,
                          ArrowRight: 7,
                        };
                        const offset = offsets[event.key];
                        if (offset === undefined && event.key !== "Home" && event.key !== "End") return;
                        event.preventDefault();
                        const cells = Array.from(
                          event.currentTarget.closest(".contrib-grid")!.querySelectorAll("button")
                        );
                        const cellIndex = cells.indexOf(event.currentTarget);
                        const next =
                          event.key === "Home" ? 0 : event.key === "End" ? cells.length - 1 : cellIndex + offset;
                        cells[Math.max(0, Math.min(cells.length - 1, next))]?.focus();
                      }}
                    />
                  ) : (
                    <span className="contrib-cell contrib-cell-empty" key={`empty-${weekday}`} />
                  )
                )}
              </div>
            ))}
          </div>
        </div>
        <div className="contrib-legend" aria-hidden="true">
          <span>Less</span>
          {[0, 1, 2, 3, 4].map((level) => (
            <span key={level} className={`contrib-cell contrib-cell-${level}`} />
          ))}
          <span>More</span>
        </div>
      </div>
      {tooltip
        ? createPortal(
            <div
              id={tooltipId}
              className="contrib-tooltip"
              role="tooltip"
              style={{ left: tooltip.left, top: tooltip.top }}
            >
              <strong>
                {numberFormat.format(tooltip.day.count)}{" "}
                {tooltip.day.count === 1 ? "contribution" : "contributions"}
              </strong>
              <span>
                {new Intl.DateTimeFormat("en-US", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  timeZone: "UTC",
                }).format(new Date(`${tooltip.day.date}T00:00:00Z`))}
              </span>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}

export function Contributions() {
  const data = useContributions();
  const days = data?.contributions ?? [];
  if (days.length === 0) return null;

  const total = data?.total?.lastYear ?? days.reduce((sum, day) => sum + day.count, 0);

  return (
    <section
      className="contrib-block"
      aria-label="Contributions"
      data-in="fade"
      style={{ "--at": "460ms" } as React.CSSProperties}
    >
      <div className="contrib-label">
        <h2>contributions</h2>
        <span className="contrib-note tabular-nums">/ {numberFormat.format(total)} in the last year</span>
        <a className="contrib-more" href="https://github.com/itsvarp" target="_blank" rel="noreferrer">
          @itsvarp
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
          </svg>
        </a>
      </div>
      <ContributionGraph days={days} />
    </section>
  );
}
