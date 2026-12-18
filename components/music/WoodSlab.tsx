import { PLAYER_SIZE } from "@/lib/music/youtube";
import { ringPath } from "@/lib/tree/rings";

// Uneven, like good and bad years. They start under the player, which hides their center.
const RADII = [108, 117, 124, 136, 143, 156, 162, 171, 185, 192, 206, 213, 226, 240, 247, 261, 276, 284, 299, 314, 322, 338];

/** The radio's body: the rings of a wood slice around the player's window. Flat, still, and always behind the player. */
export function WoodSlab() {
  const center = PLAYER_SIZE / 2 + 2;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute top-0 left-0 -z-1 size-full fill-none">
      <g transform={`translate(${center} ${center})`}>
        {RADII.map((radius, i) => (
          <path key={radius} d={ringPath(radius)} strokeWidth={i % 3 === 0 ? 2.5 : 1.25} className="stroke-paper-line" />
        ))}
      </g>
    </svg>
  );
}
