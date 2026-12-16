import type { Copy } from "./copy";

/*
  Çetele: the old way of keeping count, a notch cut into a stick for each
  one. Here the stick is the line under the name, and each visit is a notch.
  Every fifth crosses the four before it.
*/
const MAX = 25;

function jitter(index: number): number {
  return Math.sin(index * 12.9898) * 0.45;
}

export function Cetele({ visits, fresh, copy }: { visits: number; fresh: boolean; copy: Copy }) {
  const count = Math.min(visits, MAX);
  const groups = Math.ceil(count / 5);
  const width = groups * 15;
  const paths: { d: string; key: number }[] = [];

  for (let index = 0; index < count; index++) {
    const group = Math.floor(index / 5);
    const slot = index % 5;
    const x0 = group * 15 + 1;
    if (slot < 4) {
      const x = x0 + slot * 3;
      paths.push({
        key: index,
        d: `M${(x + jitter(index)).toFixed(2)} 0.75L${x.toFixed(2)} 8.25`,
      });
    } else {
      paths.push({
        key: index,
        d: `M${x0 - 1.5} 7L${x0 + 10.5} 1.75`,
      });
    }
  }

  const label = visits === 1 ? copy.firstVisit : copy.visit(visits);

  return (
    <svg
      className="cetele"
      width={width}
      height="9"
      viewBox={`0 0 ${width} 9`}
      role="img"
      aria-label={label}
    >
      <title>{label}</title>
      {paths.map((path, index) => (
        <path
          key={path.key}
          d={path.d}
          pathLength={1}
          data-fresh={fresh && index === paths.length - 1 ? "" : undefined}
        />
      ))}
    </svg>
  );
}
