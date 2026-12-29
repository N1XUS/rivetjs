/** The places of a row, counted from 0. A piece that is found by its place moves when its value changes, it is not made again. */
export const placesOf = (count: number): number[] => Array.from({ length: count }, (_, i) => i);
