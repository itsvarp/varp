import { useEffect, useState } from "react";
import { ContributionGraph, Portrait, RepoList } from "../GitHubParts";
import { posts } from "../data/blog";
import { experience } from "../data/experience";
import { GitHubIcon, MailIcon, XIcon } from "../icons";
import { timeAgo } from "../lib/format";
import { featuredRepos, useContributions, useGitHub } from "../lib/github";
import { useTaggleProfile, type DiscordPresence, type GitHubSnapshot } from "../lib/taggle";
import { SectionLabel } from "../SectionLabel";
import { WritingList } from "./BlogPage";

type HomePageProps = {
  onNavigate: (path: string) => void;
};

const VERBS: Record<number, string> = {
  0: "playing",
  1: "streaming",
  2: "listening to",
  3: "watching",
  5: "competing in",
};

function latestCommit(github: GitHubSnapshot | null) {
  const commits = github?.commits ?? [];
  return [...commits].sort(
    (a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp),
  )[0];
}

function discordLine(
  presence: DiscordPresence | null,
): { text: string; url: string | null } | null {
  if (!presence || presence.discord_status === "offline") return null;

  if (presence.listening_to_spotify && presence.spotify?.song) {
    const trackId = presence.spotify.track_id;
    return {
      text: `listening to ${presence.spotify.song}`,
      url: trackId ? `https://open.spotify.com/track/${trackId}` : null,
    };
  }

  if (presence.coding?.editor) {
    return { text: `coding in ${presence.coding.editor}`, url: null };
  }

  const activity = (presence.activities ?? []).find(
    (item) => item.type !== 4 && Boolean(item.name),
  );
  if (!activity?.name) return null;

  return {
    text: `${VERBS[activity.type ?? 0] ?? "playing"} ${activity.name}`,
    url: activity.url ?? null,
  };
}

const highlights = [
  {
    href: "https://weond.com",
    label: "Co-founder and full-stack engineer at Weond",
    external: true,
  },
  {
    href: "https://plugins.omarchy.org/plugin.html?id=vesp.omasnitch",
    label: "Omasnitch, an application firewall for Omarchy",
    external: true,
  },
  {
    href: "/blog/overthewire-bandit-first-7-levels",
    label: "OverTheWire Bandit: notes from the first 7 levels",
    external: false,
  },
];

export default function HomePage({ onNavigate }: HomePageProps) {
  const [now, setNow] = useState(() => Date.now());
  const [avatarFailed, setAvatarFailed] = useState(false);
  const { github, discord } = useTaggleProfile();
  const board = useGitHub();
  const contributions = useContributions();
  const featured = board ? featuredRepos(board.repos) : [];

  useEffect(() => {
    const clock = window.setInterval(() => setNow(Date.now()), 15_000);
    return () => window.clearInterval(clock);
  }, []);

  const commit = latestCommit(github);
  const presence = discordLine(discord);
  const commitWhen = commit ? timeAgo(commit.timestamp, now) : "";

  return (
    <>
      <section className="page hero">
        <div className="identity">
          <Portrait
            days={contributions?.contributions ?? []}
            failed={avatarFailed}
            onFail={() => setAvatarFailed(true)}
          />
          <div className="identity-text">
            <h1>Varp</h1>
            <p className="role">Developer | Researcher</p>
          </div>
          <div className="actions identity-actions">
            <a className="btn btn-ghost" href="mailto:hello@varp.dev">
              <MailIcon />
              Say hi
            </a>
            <a
              className="btn btn-icon"
              href="https://github.com/itsvarp"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
            >
              <GitHubIcon />
            </a>
            <a
              className="btn btn-icon"
              href="https://x.com/whyvarp"
              target="_blank"
              rel="noreferrer"
              aria-label="X"
            >
              <XIcon />
            </a>
          </div>
        </div>

        {commit || presence ? (
          <ul className="status-list">
            {commit ? (
              <li>
                {commit.url && !commit.private ? (
                  <a href={commit.url} target="_blank" rel="noreferrer">
                    last push {commitWhen}
                  </a>
                ) : (
                  <span>last push {commitWhen}</span>
                )}
              </li>
            ) : null}
            {presence ? (
              <li>
                {presence.url ? (
                  <a href={presence.url} target="_blank" rel="noreferrer">
                    {presence.text}
                  </a>
                ) : (
                  <span>{presence.text}</span>
                )}
              </li>
            ) : null}
          </ul>
        ) : null}

        <div className="prose">
          <p>
            i've always been drawn to the things hidden beneath the surface. the
            systems nobody sees, the protocols nobody questions, the quiet
            complexity behind a blinking cursor. at{" "}
            <a href="https://weond.com" target="_blank" rel="noreferrer">
              Weond
            </a>{" "}
            i turn that curiosity into products. to me, hacking was never about
            breaking things.
          </p>
        </div>
      </section>

      <section className="page block" id="work" aria-label="Work">
        <SectionLabel title="work" count={experience.length} />
        <ul className="line-list">
          {experience.map((item) => {
            const body = (
              <>
                <span className="line-main">{item.company}</span>
                <span className="line-meta">{item.role}</span>
              </>
            );
            return (
              <li key={item.company}>
                {item.url ? (
                  <a
                    className="line"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {body}
                  </a>
                ) : (
                  <div className="line">{body}</div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

          <section className="page block" aria-label="Projects">
            <SectionLabel
              title="projects"
              count={board?.repos.length ?? 0}
              action={{
                href: "/craft",
                label: "All projects",
                onNavigate,
              }}
            />
            {featured.length > 0 ? (
              <RepoList repos={featured} />
            ) : board ? (
              <p className="empty-note">
                projects and experiments i build will live here soon.
              </p>
            ) : null}
          </section>

          <section className="page block" aria-label="Highlights">
            <SectionLabel title="highlights" count={highlights.length} />
            <ul className="line-list">
              {highlights.map((item) => (
                <li key={item.href}>
                  {item.external ? (
                    <a
                      className="line line-solo"
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <span className="line-main">{item.label}</span>
                    </a>
                  ) : (
                    <a
                      className="line line-solo"
                      href={item.href}
                      onClick={(event) => {
                        event.preventDefault();
                        onNavigate(item.href);
                      }}
                    >
                      <span className="line-main">{item.label}</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="page block" aria-label="Writing">
            <SectionLabel
              title="writing"
              count={posts.length}
              action={{
                href: "/blog",
                label: "All writing",
                onNavigate,
              }}
            />
            <WritingList onNavigate={onNavigate} />
          </section>

          {board && board.days.length > 0 ? (
            <section className="page block" aria-label="Contributions">
              <SectionLabel
                title="contributions"
                note={`/ ${new Intl.NumberFormat("en-US").format(board.lastYear)} in the last year`}
                action={{
                  href: "https://github.com/itsvarp",
                  label: "@itsvarp",
                  external: true,
                }}
              />
              <ContributionGraph days={board.days} />
            </section>
          ) : null}
    </>
  );
}
