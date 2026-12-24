import { hashName } from "@/components/ui/tones";

const SHAPES = ["50%", "38%", "50% 50% 28% 28%", "28% 50% 50% 50%"];

const MOUTHS = [
  "M35 56h30a15 15 0 0 1-30 0Z",
  "M41 57h18a9 9 0 0 1-18 0Z",
  "M40 57.5h20a2.5 2.5 0 0 1 0 5H40a2.5 2.5 0 0 1 0-5Z",
];

/** Corner radius of a person's face, so the avatar frame matches the shape. */
export function getFaceShape(name?: string) {
  return SHAPES[(hashName(name ?? "") >> 3) % SHAPES.length];
}

/** Friendly placeholder for people without a photo. Decorative: the avatar
 * that contains it already carries the person's name. */
export function Face({ name }: { name?: string }) {
  const mouth = MOUTHS[(hashName(name ?? "") >> 5) % MOUTHS.length];
  return (
    <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
      <g fill="currentColor">
        <rect x="31" y="30" width="12" height="17" rx="6" />
        <rect x="57" y="30" width="12" height="17" rx="6" />
        <path d={mouth} />
      </g>
    </svg>
  );
}
