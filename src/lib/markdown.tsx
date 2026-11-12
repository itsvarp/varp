import { Fragment, type ReactNode } from "react";

const SHELL_COMMANDS = new Set([
  "ssh",
  "cat",
  "cd",
  "ls",
  "file",
  "find",
  "man",
  "grep",
  "pwd",
  "echo",
  "chmod",
]);

function highlightShellLine(line: string, lineKey: number): ReactNode {
  const tokens: ReactNode[] = [];
  let i = 0;
  let tokenIdx = 0;
  let expectCommand = true;

  const push = (text: string, cls?: string) => {
    const key = `${lineKey}-${tokenIdx++}`;
    tokens.push(
      cls ? (
        <span key={key} className={cls}>
          {text}
        </span>
      ) : (
        <Fragment key={key}>{text}</Fragment>
      ),
    );
  };

  while (i < line.length) {
    const rest = line.slice(i);

    // Leading or inline whitespace
    const wsMatch = rest.match(/^\s+/);
    if (wsMatch) {
      push(wsMatch[0]);
      i += wsMatch[0].length;
      continue;
    }

    // Comment
    if (rest.startsWith("#")) {
      push(rest, "tok-comment");
      break;
    }

    // Double or single quoted string
    const strMatch = rest.match(/^("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/);
    if (strMatch) {
      push(strMatch[0], "tok-string");
      i += strMatch[0].length;
      expectCommand = false;
      continue;
    }

    // Redirection like 2>/dev/null
    const redirMatch = rest.match(/^(?:\d?>>?\/[^\s]+|\d?>&\d)/);
    if (redirMatch) {
      push(redirMatch[0], "tok-operator");
      i += redirMatch[0].length;
      expectCommand = false;
      continue;
    }

    // Operators / punctuation
    const opMatch = rest.match(/^(\\|;|&&|\|\||!|\{\}|\\;)/);
    if (opMatch) {
      push(opMatch[0], "tok-operator");
      i += opMatch[0].length;
      if (opMatch[0] === "&&" || opMatch[0] === "||" || opMatch[0] === ";") {
        expectCommand = true;
      }
      continue;
    }

    // Word token
    const wordMatch = rest.match(/^[^\s]+/);
    if (wordMatch) {
      const word = wordMatch[0];
      if (expectCommand || SHELL_COMMANDS.has(word)) {
        push(word, "tok-cmd");
        expectCommand = false;
      } else if (/^-[A-Za-z0-9-]+$/.test(word)) {
        push(word, "tok-flag");
        if (word === "-exec") {
          expectCommand = true;
        }
      } else if (/^\d+[a-zA-Z]?$/.test(word)) {
        push(word, "tok-num");
      } else if (word.includes("/") || word.startsWith(".")) {
        push(word, "tok-path");
      } else if (word.includes("@")) {
        push(word, "tok-host");
      } else {
        push(word, "tok-arg");
      }
      i += word.length;
      continue;
    }

    push(line[i]);
    i += 1;
  }

  return tokens;
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const raw = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (raw.startsWith("**") && raw.endsWith("**")) {
      nodes.push(
        <strong key={key}>
          {renderInline(raw.slice(2, -2), `${key}-b`)}
        </strong>,
      );
    } else if (raw.startsWith("*") && raw.endsWith("*")) {
      nodes.push(
        <em key={key}>{renderInline(raw.slice(1, -1), `${key}-i`)}</em>,
      );
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      nodes.push(
        <code key={key} className="md-inline-code">
          {raw.slice(1, -1)}
        </code>,
      );
    } else if (raw.startsWith("[")) {
      const linkMatch = raw.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        const isExternal = /^https?:\/\//.test(href);
        nodes.push(
          <a
            key={key}
            href={href}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noreferrer" : undefined}
          >
            {label}
          </a>,
        );
      } else {
        nodes.push(raw);
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function renderMarkdown(source: string): ReactNode[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === "") {
      i += 1;
      continue;
    }

    // Fenced code block
    if (line.trimStart().startsWith("```")) {
      const lang = line.trim().slice(3).trim().toLowerCase();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trimStart().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // skip closing fence

      const isShell = lang === "bash" || lang === "sh" || lang === "shell";
      blocks.push(
        <pre key={`b-${blockKey++}`} className="md-code">
          <code>
            {codeLines.map((codeLine, lineIdx) => (
              <Fragment key={lineIdx}>
                {isShell ? highlightShellLine(codeLine, lineIdx) : codeLine}
                {lineIdx < codeLines.length - 1 ? "\n" : null}
              </Fragment>
            ))}
          </code>
        </pre>,
      );
      continue;
    }

    // Horizontal rule
    if (/^---+$/.test(line.trim())) {
      blocks.push(<hr key={`b-${blockKey++}`} className="md-hr" />);
      i += 1;
      continue;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2], `h-${blockKey}`);
      const key = `b-${blockKey++}`;
      if (level === 1) {
        blocks.push(
          <h2 key={key} className="md-h1">
            {content}
          </h2>,
        );
      } else if (level === 2) {
        blocks.push(
          <h3 key={key} className="md-h2">
            {content}
          </h3>,
        );
      } else {
        blocks.push(
          <h4 key={key} className="md-h3">
            {content}
          </h4>,
        );
      }
      i += 1;
      continue;
    }

    // Unordered list
    if (/^-\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^-\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^-\s+/, ""));
        i += 1;
      }
      const listKey = `b-${blockKey++}`;
      blocks.push(
        <ul key={listKey} className="md-list">
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `${listKey}-${idx}`)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Paragraph (preserve soft line breaks inside the same paragraph block)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trimStart().startsWith("```") &&
      !/^---+$/.test(lines[i].trim()) &&
      !/^#{1,3}\s+/.test(lines[i]) &&
      !/^-\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i += 1;
    }

    const paraKey = `b-${blockKey++}`;
    blocks.push(
      <p key={paraKey} className="md-p">
        {paraLines.map((pLine, idx) => (
          <Fragment key={idx}>
            {renderInline(pLine, `${paraKey}-${idx}`)}
            {idx < paraLines.length - 1 ? <br /> : null}
          </Fragment>
        ))}
      </p>,
    );
  }

  return blocks;
}
