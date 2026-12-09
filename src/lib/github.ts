import { useEffect, useState } from "react";

export type Repo = {
  name: string;
  description: string;
  stars: number;
  url: string;
  language: string | null;
};

export type ContributionDay = {
  date: string;
  count: number;
  level: number;
};

export type GitHubBoard = {
  repos: Repo[];
  days: ContributionDay[];
  lastYear: number;
  publicRepos: number;
};

type RepoResponse = {
  name?: string;
  description?: string | null;
  stargazers_count?: number;
  html_url?: string;
  language?: string | null;
  fork?: boolean;
};

type UserResponse = {
  public_repos?: number;
};

type ContributionResponse = {
  total?: { lastYear?: number };
  contributions?: ContributionDay[];
};

const CONTRIBUTIONS_CACHE_KEY = "varp:contributions:v1";
const CACHE_MAX_AGE = 24 * 60 * 60 * 1000;
let contributionsPending: Promise<ContributionResponse> | null = null;

function validContributions(value: unknown): value is ContributionResponse {
  if (!value || typeof value !== "object") return false;
  const data = value as ContributionResponse;
  return Array.isArray(data.contributions) && data.contributions.length <= 400
    && data.contributions.every((day) => day && typeof day.date === "string"
      && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && Number.isFinite(Date.parse(day.date))
      && Number.isFinite(day.count) && day.count >= 0
      && Number.isInteger(day.level) && day.level >= 0 && day.level <= 4)
    && (data.total?.lastYear === undefined || (Number.isFinite(data.total.lastYear) && data.total.lastYear >= 0));
}

function readContributionsCache(): ContributionResponse | null {
  try {
    const cached = JSON.parse(localStorage.getItem(CONTRIBUTIONS_CACHE_KEY) ?? "null");
    const age = Date.now() - cached?.savedAt;
    return age >= 0 && age < CACHE_MAX_AGE && validContributions(cached?.data)
      ? cached.data : null;
  } catch {
    return null;
  }
}

function loadContributions(): Promise<ContributionResponse> {
  if (!contributionsPending) {
    contributionsPending = fetch("https://github-contributions-api.jogruber.de/v4/itsvarp?y=last")
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load contributions");
        const data: unknown = await response.json();
        if (!validContributions(data)) throw new Error("Invalid contribution data");
        try {
          localStorage.setItem(CONTRIBUTIONS_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), data }));
        } catch {
          // Storage may be disabled; fresh data can still render normally.
        }
        return data;
      })
      .catch((error: unknown) => {
        contributionsPending = null;
        throw error;
      });
  }
  return contributionsPending;
}

/** Render cached activity immediately and refresh independently of repository requests. */
export function useContributions(): ContributionResponse | null {
  const [data, setData] = useState(readContributionsCache);
  useEffect(() => {
    let live = true;
    loadContributions().then((next) => {
      if (live) setData(next);
    }).catch(() => {
      // Keep the last known activity when the network is unavailable.
    });
    return () => { live = false; };
  }, []);
  return data;
}

let pending: Promise<GitHubBoard> | null = null;

function loadGitHub(): Promise<GitHubBoard> {
  if (!pending) {
    pending = Promise.all([
      fetch("https://api.github.com/users/itsvarp").then(
        (response) => response.json() as Promise<UserResponse>,
      ),
      fetch(
        "https://api.github.com/users/itsvarp/repos?per_page=100&sort=updated",
      ).then((response) => response.json() as Promise<RepoResponse[]>),
      loadContributions(),
    ])
      .then(([user, repos, contributions]) => {
        const list = (Array.isArray(repos) ? repos : [])
          .filter((repo) => repo.name && repo.html_url && !repo.fork)
          .map((repo) => ({
            name: repo.name ?? "",
            description: repo.description?.trim() ?? "",
            stars: repo.stargazers_count ?? 0,
            url: repo.html_url ?? "",
            language: repo.language ?? null,
          }))
          .sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));

        return {
          repos: list,
          days: contributions.contributions ?? [],
          lastYear: contributions.total?.lastYear ?? 0,
          publicRepos: user.public_repos ?? list.length,
        };
      })
      .catch((error: unknown) => {
        pending = null;
        throw error;
      });
  }

  return pending;
}

export function useGitHub(): GitHubBoard | null {
  const [board, setBoard] = useState<GitHubBoard | null>(null);

  useEffect(() => {
    let live = true;
    loadGitHub()
      .then((next) => {
        if (live) setBoard(next);
      })
      .catch(() => {
        if (live) setBoard(null);
      });
    return () => {
      live = false;
    };
  }, []);

  return board;
}

export function featuredRepos(repos: Repo[]): Repo[] {
  const described = repos.filter((repo) => repo.description);
  const source = described.length >= 4 ? described : repos;
  return source.slice(0, 6);
}
