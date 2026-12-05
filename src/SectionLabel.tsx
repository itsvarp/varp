import type { ReactNode } from "react";
import { ArrowRightIcon } from "./icons";

type SectionAction = {
  href: string;
  label: string;
  onNavigate?: (path: string) => void;
  external?: boolean;
};

type SectionLabelProps = {
  title: string;
  count?: number;
  note?: string;
  action?: SectionAction;
};

export function SectionLabel({ title, count, note, action }: SectionLabelProps) {
  let actionNode: ReactNode = null;

  if (action) {
    const inner = (
      <>
        {action.label}
        <ArrowRightIcon />
      </>
    );

    if (action.onNavigate) {
      actionNode = (
        <a
          className="section-more"
          href={action.href}
          onClick={(event) => {
            event.preventDefault();
            action.onNavigate?.(action.href);
          }}
        >
          {inner}
        </a>
      );
    } else {
      actionNode = (
        <a
          className="section-more"
          href={action.href}
          target={action.external ? "_blank" : undefined}
          rel={action.external ? "noreferrer" : undefined}
        >
          {inner}
        </a>
      );
    }
  }

  return (
    <div className="section-label">
      <h2>{title}</h2>
      {note ? (
        <span className="section-count">{note}</span>
      ) : count && count > 0 ? (
        <span className="section-count">/{String(count).padStart(2, "0")}</span>
      ) : null}
      {actionNode}
    </div>
  );
}
