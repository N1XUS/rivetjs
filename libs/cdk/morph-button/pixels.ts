/** Between the shape and the edge of the screen, in pixels. */
export const MARGIN = 16;

/** Reads a length of a computed style as a number. */
export const pixelsOf = (value: string): number => parseFloat(value) || 0;

/** Writes a length for a style, with two decimals. */
export const px = (value: number): string => `${value.toFixed(2)}px`;
