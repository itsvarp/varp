import { useEffect, useState } from "react";
import { connectTaggleSocket } from "./lib/taggleSocket";

const API_URL =
  (import.meta.env.VITE_ACTIVITY_API_URL as string | undefined) ??
  "http://localhost:4000";
const USERNAME =
  (import.meta.env.VITE_ACTIVITY_USERNAME as string | undefined) ?? "itsvarp";

type Commit = {
  sha: string;
  message: string | null;
  repo: string | null;
  private: boolean;
  url: string | null;
  timestamp: string;
};

type PullRequest = {
  id: number;
  title: string | null;
  repo: string | null;
  state: string;
  private: boolean;
  url: string | null;
  updated_at: string;
};

type Issue = {
  number: number;
  title: string | null;
  repo: string | null;
  state: string;
  private: boolean;
  url: string | null;
  updated_at: string;
};

type Snapshot = {
  user?: { avatar_url?: string | null };
  commits?: Commit[];
  pull_requests?: PullRequest[];
  issues?: Issue[];
};

type Activity = {
  id: string;
  verb: string;
  repo: string;
  title: string;
  url: string | null;
  timestamp: string;
  avatarUrl: string | null;
};

function relativeTime(iso: string, now: number): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "";

  const seconds = Math.max(0, Math.round((now - then) / 1000));
  if (seconds < 60) return "just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;

  return `${Math.floor(months / 12)}y ago`;
}

function normalize(snapshot: Snapshot | undefined): Activity[] {
  if (!snapshot) return [];

  const avatarUrl = snapshot.user?.avatar_url ?? null;

  const commits: Activity[] = (snapshot.commits ?? []).map((commit) => ({
    id: `commit-${commit.sha}`,
    verb: "pushed to",
    repo: commit.repo ?? "private repository",
    title: commit.private
      ? "Private repository activity"
      : (commit.message ?? "Commit"),
    url: commit.private ? null : commit.url,
    timestamp: commit.timestamp,
    avatarUrl,
  }));

  const pullRequests: Activity[] = (snapshot.pull_requests ?? []).map((pr) => ({
    id: `pull-request-${pr.id}`,
    verb: "pull request in",
    repo: pr.repo ?? "private repository",
    title: pr.private
      ? "Private repository activity"
      : (pr.title ?? "Pull request"),
    url: pr.private ? null : pr.url,
    timestamp: pr.updated_at,
    avatarUrl,
  }));

  const issues: Activity[] = (snapshot.issues ?? []).map((issue) => ({
    id: `issue-${issue.number}-${issue.updated_at}`,
    verb: "issue in",
    repo: issue.repo ?? "private repository",
    title: issue.private
      ? "Private repository activity"
      : (issue.title ?? "Issue"),
    url: issue.private ? null : issue.url,
    timestamp: issue.updated_at,
    avatarUrl,
  }));

  return [...commits, ...pullRequests, ...issues]
    .filter((item) => !Number.isNaN(Date.parse(item.timestamp)))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

export default function Activity() {
  const [item, setItem] = useState<Activity | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `${API_URL}/v1/users/${encodeURIComponent(USERNAME)}`,
          {
            signal: controller.signal,
            cache: "no-store",
            headers: { accept: "application/json" },
          },
        );

        if (!response.ok) return;

        const payload = (await response.json()) as { data?: Snapshot };
        const [latest] = normalize(payload.data);
        if (latest) {
          setItem(latest);
          setNow(Date.now());
        }
      } catch {
        // Keep the last known activity if the API is unreachable.
      }
    }

    load();
    const disconnect = connectTaggleSocket<Snapshot>({
      apiUrl: API_URL,
      subscribeToId: USERNAME,
      eventType: "ACTIVITY_UPDATE",
      onData: (snapshot) => {
        const [latest] = normalize(snapshot);
        if (latest) {
          setItem(latest);
          setNow(Date.now());
        }
      },
    });

    return () => {
      controller.abort();
      disconnect();
    };
  }, []);

  if (!item) return null;

  const content = (
    <>
      {item.avatarUrl ? (
        <img
          className="activity-avatar"
          src={item.avatarUrl}
          alt=""
          width={64}
          height={64}
          loading="lazy"
        />
      ) : null}

      <span className="activity-body">
        <span className="activity-head">
          <span className="activity-verb">{item.verb}</span>
          <span className="activity-time">
            {relativeTime(item.timestamp, now)}
          </span>
        </span>
        <span className="activity-repo">{item.repo}</span>
        <span className="activity-title">{item.title}</span>
      </span>
    </>
  );

  if (!item.url) {
    return (
      <aside className="activity" aria-label="GitHub activity">
        {content}
      </aside>
    );
  }

  return (
    <a
      className="activity"
      href={item.url}
      target="_blank"
      rel="noreferrer"
      aria-label={`GitHub activity: ${item.title}`}
    >
      {content}
    </a>
  );
}