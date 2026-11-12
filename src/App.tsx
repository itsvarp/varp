import "./App.css";
import Activity from "./Activity";
import DiscordActivity from "./DiscordActivity";
import { ArrowIcon, GitHubIcon, XIcon } from "./icons";

type ExperienceItem = {
  role: string;
  company: string;
  logo: "omniveen" | "bklaw" | "df";
  mark: string;
  description: string;
  url?: string;
};

const experience: ExperienceItem[] = [
  {
    role: "Founder Developer",
    company: "OMNIVEEN",
    logo: "omniveen",
    mark: "O",
    description: "Team management and full-stack engineering",
    url: "https://omniveen.com",
  },
  {
    role: "IT Support",
    company: "BK Law",
    logo: "bklaw",
    mark: "BK",
    description: "IT operations and digital systems management",
    url: "https://avbulentkose.com",
  },
  {
    role: "Frontend Developer",
    company: "DF Advertising agency",
    logo: "df",
    mark: "DF",
    description: "Digital advertising management and corporate website designs",
    url: "https://derinfikirler.com.tr",
  },
];

function Role({ item }: { item: ExperienceItem }) {
  const company = (
    <>
      <span className={`logo logo-${item.logo}`} aria-hidden="true">
        {item.mark}
      </span>
      <span className="company-name">{item.company}</span>
    </>
  );

  return (
    <>
      <p className="role-head">
        <span className="role-name">{item.role}</span>
        <span className="role-at">at</span>
        {item.url ? (
          <a
            className="company"
            href={item.url}
            target="_blank"
            rel="noreferrer"
          >
            {company}
            <ArrowIcon className="arrow" />
          </a>
        ) : (
          <span className="company company-static">{company}</span>
        )}
      </p>
      <p className="role-desc">{item.description}</p>
    </>
  );
}

function App() {
  return (
    <>
      <main className="stage">
      <div className="page">
        <section className="intro">
          <div className="intro-head">
            <span className="brand">Varp</span>

            <div className="meta">
              <h1 className="title">Developer | Researcher</h1>

              <nav className="links" aria-label="Sosyal medya">
                <a
                  href="https://github.com/itsvarp"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="GitHub: itsvarp"
                >
                  <GitHubIcon className="icon" />
                  <span>itsvarp</span>
                </a>

                <a
                  href="https://x.com/whoisvarp"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="X: whoisvarp"
                >
                  <XIcon className="icon" />
                  <span>whoisvarp</span>
                </a>
              </nav>
            </div>
          </div>

          <p className="manifesto">
            i've always been drawn to the things hidden beneath the surface. the
            systems nobody sees, the protocols nobody questions, the quiet
            complexity behind a blinking cursor. to me, hacking was never about
            breaking things.
          </p>
        </section>

        <section className="experience" aria-label="Experience">
          <ol className="roles">
            {experience.map((item) => (
              <li className="role" key={item.company}>
                <Role item={item} />
              </li>
            ))}
          </ol>
        </section>
      </div>
    </main>

      <div className="activity-stack">
        <DiscordActivity />
        <Activity />
      </div>
    </>
  );
}

export default App;