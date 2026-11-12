import { useEffect, useState } from "react";
import { useTaggleProfile, type GitHubSnapshot } from "./lib/taggle";

type ActivityItem = {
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

function normalize(snapshot: GitHubSnapshot | null): ActivityItem[] {
  if (!snapshot) return [];

  const avatarUrl = snapshot.user?.avatar_url ?? null;

  const commits: ActivityItem[] = (snapshot.commits ?? []).map((commit) => ({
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

  const pullRequests: ActivityItem[] = (snapshot.pull_requests ?? []).map(
    (pr) => ({
      id: `pull-request-${pr.id}`,
      verb: "pull request in",
      repo: pr.repo ?? "private repository",
      title: pr.private
        ? "Private repository activity"
        : (pr.title ?? "Pull request"),
      url: pr.private ? null : pr.url,
      timestamp: pr.updated_at,
      avatarUrl,
    }),
  );

  const issues: ActivityItem[] = (snapshot.issues ?? []).map((issue) => ({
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
  const { github } = useTaggleProfile();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  const [item] = normalize(github);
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
