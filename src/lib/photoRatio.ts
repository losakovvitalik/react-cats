/** The tallest box a photo gets: portrait 4:5, as on Instagram. */
export const MIN_RATIO = 4 / 5
/** The widest box: 16:9. */
export const MAX_RATIO = 16 / 9
/** The box used until a photo's real size is known. */
export const DEFAULT_RATIO = 4 / 3
/** Cropping up to this share of a photo goes unnoticed; beyond it, show it whole. */
const MAX_CROP = 0.1

/** Box ratio (width / height) for a photo with the given natural ratio. */
export const clampRatio = (ratio: number) => Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio))

/**
 * Whether the photo can simply fill its box (`object-fit: cover`). If not, it
 * is shown whole (`contain`) over a blurred copy of itself, so a very tall or
 * very wide cat never loses its head or tail.
 */
export function fillsBox(ratio: number): boolean {
  const box = clampRatio(ratio)
  const crop = 1 - Math.min(ratio, box) / Math.max(ratio, box)
  return crop <= MAX_CROP
}

// Natural ratios of photos already loaded. Rows of the virtual list unmount
// when they leave the screen; when one comes back, it has its final size at once.
const knownRatios = new Map<string, number>()

export const rememberRatio = (id: string, ratio: number) => {
  knownRatios.set(id, ratio)
}

export const getKnownRatio = (id: string): number | undefined => knownRatios.get(id)
