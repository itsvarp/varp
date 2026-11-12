import { crafts } from "../data/craft";
import { ArrowIcon } from "../icons";

export default function CraftPage() {
  return (
    <section className="section" aria-label="Craft">
      {crafts.length === 0 ? (
        <p className="empty-note">
          projects and experiments i build will live here soon.
        </p>
      ) : (
        <ol className="roles">
          {crafts.map((item) => (
            <li className="role" key={item.name}>
              <p className="role-head">
                {item.url ? (
                  <a
                    className="company"
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span className="company-name">{item.name}</span>
                    <ArrowIcon className="arrow" />
                  </a>
                ) : (
                  <span className="role-name">{item.name}</span>
                )}
                {item.year ? (
                  <span className="role-at">{item.year}</span>
                ) : null}
              </p>
              <p className="role-desc">{item.description}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
