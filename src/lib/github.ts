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
      fetch("https://github-contributions-api.jogruber.de/v4/itsvarp?y=last").then(
        (response) => response.json() as Promise<ContributionResponse>,
      ),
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
