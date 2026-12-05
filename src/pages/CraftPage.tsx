import { RepoList } from "../GitHubParts";
import { crafts } from "../data/craft";
import { useGitHub } from "../lib/github";
import { SectionLabel } from "../SectionLabel";

export function ProjectList() {
  if (crafts.length === 0) {
    return (
      <p className="empty-note">
        projects and experiments i build will live here soon.
      </p>
    );
  }

  return (
    <ul className="line-list">
      {crafts.map((item) => {
        const body = (
          <>
            <span className="line-main">{item.name}</span>
            {item.description ? (
              <span className="line-meta">{item.description}</span>
            ) : null}
          </>
        );

        return (
          <li key={item.name}>
            {item.url ? (
              <a className="line" href={item.url} target="_blank" rel="noreferrer">
                {body}
              </a>
            ) : (
              <div className="line">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function CraftPage() {
  const board = useGitHub();
  const repos = board?.repos ?? [];
  const total = crafts.length + repos.length;

  return (
    <section className="page subpage" aria-label="Craft">
      <SectionLabel title="projects" count={total} />
      {crafts.length > 0 ? <ProjectList /> : null}
      {repos.length > 0 ? <RepoList repos={repos} /> : null}
      {board && total === 0 ? (
        <p className="empty-note">
          projects and experiments i build will live here soon.
        </p>
      ) : null}
    </section>
  );
}
