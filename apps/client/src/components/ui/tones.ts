/** The four neutral tones that identify spaces and people. The colors live in
 * workspace-design.css (`--tone-<name>-*`) so they follow the color scheme. */
export const TONES = ["ink", "gray", "green", "ash"] as const;
export type Tone = (typeof TONES)[number];

export function hashName(input: string) {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function getTone(name?: string): Tone {
  return TONES[hashName(name ?? "") % TONES.length];
}
