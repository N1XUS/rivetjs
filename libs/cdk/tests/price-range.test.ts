// `@rivetjs/cdk/price-range`, sums only: columns of prices, what is in a range, ends that open, the nearest product, paths.
import { describe, expect, it } from "vitest";
import {
  countInRange,
  dotPaths,
  endsOf,
  formOf,
  graphPaths,
  handlePlaces,
  nearestRange,
  priceFieldText,
  priceShelf,
  restOf,
  stepFrom,
  valueOf,
} from "../price-range/index.tsx";

const scale = { min: 0, max: 20000, step: 500 };
const values = [0, 499, 500, 1200, 1250, 1800, 1800, 9900, 20000, 45000];

describe("price shelf", () => {
  it("puts every product into one column, dear ones into the last", () => {
    const shelf = priceShelf({ values, ...scale });
    expect(shelf.counts.length).toBe(40);
    expect(shelf.counts.slice(0, 4)).toEqual([2, 1, 2, 2]);
    expect(shelf.counts.at(-1)).toBe(2);
    expect(shelf.total).toBe(values.length);
    expect(Math.max(...shelf.hill)).toBeCloseTo(1, 5);
  });

  it("has 48 columns at most", () => {
    expect(priceShelf({ values, min: 0, max: 20000, step: 100 }).counts.length).toBeLessThanOrEqual(48);
  });

  it("counts both ends of a range and everything above an open one", () => {
    const shelf = priceShelf({ values, ...scale });
    expect(countInRange(shelf, [null, null])).toBe(10);
    expect(countInRange(shelf, [1200, 1800])).toBe(4);
    expect(countInRange(shelf, [1201, 1799])).toBe(1);
    expect(countInRange(shelf, [9901, null])).toBe(2);
    expect(countInRange(shelf, [2000, 9000])).toBe(0);
  });

  it("works from counts alone", () => {
    const shelf = priceShelf({ counts: [4, 0, 10, 2], ...scale });
    expect(shelf.total).toBe(16);
    expect(countInRange(shelf, [null, null])).toBe(16);
    expect(countInRange(shelf, [10000, null])).toBe(12);
    expect(countInRange(shelf, [5000, 9999])).toBe(0);
  });

  it("an end at the end of the scale is no limit", () => {
    expect(valueOf(0, 20000, scale)).toEqual([null, null]);
    expect(valueOf(500, 19999, scale)).toEqual([500, 19999]);
    expect(endsOf([null, 99999], scale)).toEqual([0, 20000]);
  });

  it("steps from a typed price to the next mark", () => {
    expect(restOf(1234, scale)).toBe(1000);
    expect(stepFrom(1234, 1, scale)).toBe(1500);
    expect(stepFrom(1234, -1, scale)).toBe(1000);
    expect(stepFrom(1500, 1, scale)).toBe(2000);
  });

  it("opens an empty range as far as the nearest product", () => {
    const shelf = priceShelf({ values, ...scale });
    const next = nearestRange(shelf, [3000, 5000])!;
    expect(countInRange(shelf, next)).toBeGreaterThan(0);
    expect(next[0]).toBeLessThanOrEqual(1800);
    expect(next[1]).toBe(5000);
    expect(nearestRange(shelf, [10000, 12000])![0]).toBeLessThanOrEqual(9900);
  });
});

describe("price graph", () => {
  it("does not depend on the range: the paths of a form are the same for the same products", () => {
    const shelf = priceShelf({ values, ...scale });
    for (const form of [0, 0.5, 1]) expect(graphPaths(shelf, form)).toEqual(graphPaths(priceShelf({ values: [...values].reverse(), ...scale }), form));
    expect(graphPaths.length).toBeLessThanOrEqual(2);
  });

  it("draws one dot for each product, in or out", () => {
    const shelf = priceShelf({ values, ...scale });
    const dots = (path: string) => path.match(/M/g)?.length ?? 0;
    for (const range of [
      [null, null],
      [1201, 1800],
      [2000, 9000],
    ] as const) {
      const [out, lit] = dotPaths(shelf, range);
      expect(dots(lit)).toBe(countInRange(shelf, range));
      expect(dots(out) + dots(lit)).toBe(values.length);
      // Safari scales the round ends of lines without a length.
      expect(out + lit).not.toMatch(/h0(?!\.)/);
    }
  });

  it("falls back to bars when a column has too many products for dots", () => {
    expect(formOf(priceShelf({ values: Array.from({ length: 30 }, () => 700), ...scale }), "dots")).toBe("bars");
    expect(formOf(priceShelf({ values, ...scale }), "dots")).toBe("dots");
  });

  it("stands two handles side by side when their prices are close", () => {
    expect(handlePlaces(40, 200, 300)).toEqual([40, 200]);
    for (const [from, to] of [
      [100, 100],
      [0, 5],
      [295, 300],
      [150, 160],
    ] as const) {
      const [a, b] = handlePlaces(from, to, 300);
      expect(b - a).toBeCloseTo(27, 5);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(b).toBeLessThanOrEqual(300);
    }
  });

  it("writes prices for the fields", () => {
    const format = { currency: "EUR", locale: "en-US", max: 20000 };
    expect(priceFieldText("from", 4000, format)).toBe("40");
    expect(priceFieldText("to", 20000, format)).toBe("200+");
    expect(priceFieldText("to", 1950, format)).toBe("19.50");
  });
});
