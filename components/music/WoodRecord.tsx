import { ringPath, woodSlice } from "@/lib/music/rings";

const heartwood = [8, 16, 24].map(ringPath);

type Props = { sessions: number; turning?: boolean; className: string };

/** A slice of wood with one ring per focus session finished today. Decorative: callers give the count as text. */
export function WoodRecord({ sessions, turning = false, className }: Props) {
  const { rings, bark } = woodSlice(sessions);

  return (
    <svg
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      data-turning={turning}
      className={`wood-record shrink-0 fill-none ${className}`}
    >
      <path d={ringPath(bark)} strokeWidth="2.5" className="fill-paper-line stroke-ink-muted" />
      {heartwood.map((d) => (
        <path key={d} d={d} strokeWidth="1.5" className="stroke-node-off" />
      ))}
      {rings.map((radius, i) => {
        const newest = i === rings.length - 1;
        return (
          <path
            key={radius}
            d={ringPath(radius)}
            strokeWidth={newest ? 2.5 : 1.25}
            className={newest ? "stroke-accent" : "stroke-ink-muted"}
          />
        );
      })}
      <path d={`M4 0L${bark * 0.8} 2`} strokeWidth="1.5" strokeLinecap="round" className="stroke-ink-muted" />
      <circle r="2.5" className="fill-ink-muted" />
    </svg>
  );
}
