/** Writes a width as CSS, a plain number as pixels. */
export const cssLength = (width: number | string | undefined): string | undefined =>
  typeof width === "number" ? `${width}px` : width;
