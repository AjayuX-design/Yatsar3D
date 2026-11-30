import { christmasOn } from "@/lib/site";

/*
  Light falling snow for the Christmas switch (NEXT_PUBLIC_CHRISTMAS=true).
  Pure CSS, no script. It ignores clicks, sits on top of the page, and is off
  for people who ask their device for less motion. Values are fixed per flake
  (not random) so the server and the browser draw the same thing.
  Each flake has two layers: the outer one falls, the inner one sways and spins.
*/
export type SnowVariant = "flakes" | "puffs" | "mixed";

const COUNT = 26;
const PHONE_COUNT = 13;

const css = `
@keyframes snow-fall { from { transform: translate3d(0,-8vh,0); } to { transform: translate3d(0,108vh,0); } }
@keyframes snow-sway { 0%,100% { transform: translateX(-14px) rotate(-12deg); } 50% { transform: translateX(14px) rotate(14deg); } }
@keyframes snow-twinkle { 0%,100% { opacity: var(--o); } 50% { opacity: calc(var(--o) * .35); } }
@media (prefers-reduced-motion: reduce) { .snow { display: none; } }
`;

/** A six-arm flake with a small dot at every tip and a round middle. Cute, not sharp. */
function Flake() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" className="size-full">
      <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
      <g fill="currentColor" stroke="none">
        <circle cx="12" cy="2.6" r="1.6" /><circle cx="12" cy="21.4" r="1.6" />
        <circle cx="3.9" cy="7.3" r="1.6" /><circle cx="20.1" cy="16.7" r="1.6" />
        <circle cx="3.9" cy="16.7" r="1.6" /><circle cx="20.1" cy="7.3" r="1.6" />
        <circle cx="12" cy="12" r="2.4" />
      </g>
    </svg>
  );
}

/** A soft round puff with a lighter middle, like a cotton ball. */
function Puff() {
  return (
    <svg viewBox="0 0 24 24" className="size-full">
      <circle cx="12" cy="12" r="10" fill="currentColor" opacity=".55" />
      <circle cx="12" cy="12" r="6" fill="currentColor" />
    </svg>
  );
}

/** A tiny four-point sparkle. */
function Sparkle() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className="size-full">
      <path d="M12 1c1 6 5 10 11 11-6 1-10 5-11 11-1-6-5-10-11-11 6-1 10-5 11-11z" />
    </svg>
  );
}

function pick(variant: SnowVariant, i: number) {
  if (variant === "flakes") return { Shape: Flake, size: 13 + ((i * 7) % 10), twinkle: false };
  if (variant === "puffs") return { Shape: Puff, size: 7 + ((i * 5) % 9), twinkle: false };
  const k = i % 4; // mixed: flakes, puffs and sparkles together
  if (k === 0 || k === 2) return { Shape: Flake, size: 13 + ((i * 7) % 8), twinkle: false };
  if (k === 1) return { Shape: Puff, size: 6 + ((i * 5) % 7), twinkle: false };
  return { Shape: Sparkle, size: 8 + ((i * 3) % 6), twinkle: true };
}

export function Snow({ variant = "mixed", contained = false, force = false }: { variant?: SnowVariant; contained?: boolean; force?: boolean }) {
  if (!force && !christmasOn()) return null;
  return (
    <div
      aria-hidden="true"
      className={`snow pointer-events-none inset-0 overflow-hidden ${contained ? "absolute" : "fixed z-[90]"}`}
    >
      <style>{css}</style>
      {Array.from({ length: COUNT }, (_, i) => {
        const { Shape, size, twinkle } = pick(variant, i);
        const o = 0.3 + ((i * 3) % 4) * 0.1;
        const fall = 18 + ((i * 5) % 14);
        return (
          <div
            key={i}
            className={`absolute top-0 text-slate ${i >= PHONE_COUNT ? "max-md:hidden" : ""}`}
            style={{
              left: `${(i * 37) % 100}%`,
              width: size,
              height: size,
              animation: `snow-fall ${fall}s linear ${-((i * 29) % 30)}s infinite`,
            }}
          >
            <div
              className="size-full"
              style={{
                ["--o" as string]: o,
                opacity: o,
                animation: `snow-sway ${5 + (i % 4)}s ease-in-out ${-(i % 5)}s infinite${twinkle ? `, snow-twinkle ${2.4 + (i % 3)}s ease-in-out infinite` : ""}`,
              }}
            >
              <Shape />
            </div>
          </div>
        );
      })}
    </div>
  );
}
