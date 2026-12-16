/*
  The introduction, as published on cuft.dev.
*/

function Words({ text }: { text: string }) {
  const parts = text.split(/(Weond)/);
  return (
    <>
      {parts.map((part, index) =>
        part === "Weond" ? (
          <a
            key={index}
            href="https://weond.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-ink underline decoration-ink-3 decoration-1 underline-offset-[3px] transition-colors hover:decoration-ink"
          >
            Weond
          </a>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

const TEXT =
  "I've always been drawn to the things hidden beneath the surface. The systems nobody sees, the protocols nobody questions, the quiet complexity behind a blinking cursor. At Weond I turn that curiosity into products. To me, hacking was never about breaking things.";

export function Bio() {
  return (
    <p className="mt-5 text-ink-2">
      <Words text={TEXT} />
    </p>
  );
}
