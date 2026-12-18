import { Icon } from "@/components/Icon";
import { ringPath, SLICE_BARK, SLICE_PICTURE, sliceRings } from "@/lib/tree/rings";

type Props = { image: string | null; sessions: number; turning: boolean };

/** The radio's record: a slice of wood with one ring per focus session finished today, and the album picture in the middle. */
export function WoodSlice({ image, sessions, turning }: Props) {
  return (
    <div aria-hidden="true" data-turning={turning || undefined} className="slice relative size-[132px] shrink-0">
      <svg viewBox="-50 -50 100 100" className="size-full fill-none">
        <path d={ringPath(SLICE_BARK)} strokeWidth="2" className="fill-paper-line stroke-ink-muted" />
        {sliceRings(sessions).map((radius) => (
          <path key={radius} d={ringPath(radius)} strokeWidth="1.2" className="stroke-moss" />
        ))}
      </svg>
      <div
        className="absolute inset-0 m-auto grid place-items-center overflow-hidden rounded-full border-2 border-ink-muted bg-node-off text-ink-muted"
        style={{ width: `${2 * SLICE_PICTURE}%`, height: `${2 * SLICE_PICTURE}%` }}
      >
        {image ? (
          // Loaded straight from Jamendo: next/image would keep a copy on our server.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" referrerPolicy="no-referrer" className="size-full object-cover" />
        ) : (
          <Icon name="radio" />
        )}
      </div>
    </div>
  );
}
