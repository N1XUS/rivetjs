// The promo card of the storefront showcase: every month has its season, in both halves of the world.
import { strict as assert } from "node:assert";
import { describe, test } from "vitest";

import { seasonOf } from "../examples/showcase-storefront/src/season.ts";

const seasonsOf2026 = (hemisphere?: "north" | "south") => Array.from({ length: 12 }, (_, month) => seasonOf(new Date(Date.UTC(2026, month, 15)), hemisphere));

describe("seasonOf", () => {
  test("a fixed day in each season", () => {
    assert.equal(seasonOf(new Date("2026-01-20T09:00:00Z")), "winter");
    assert.equal(seasonOf(new Date("2026-04-20T09:00:00Z")), "spring");
    assert.equal(seasonOf(new Date("2026-07-20T09:00:00Z")), "summer");
    assert.equal(seasonOf(new Date("2026-10-20T09:00:00Z")), "autumn");
  });

  test("a season starts with a month and does not depend on the time zone of the server", () => {
    assert.equal(seasonOf(new Date("2026-11-30T23:59:59Z")), "autumn");
    assert.equal(seasonOf(new Date("2026-12-01T00:00:00Z")), "winter");
    assert.equal(seasonOf(new Date("2026-02-28T23:59:59Z")), "winter");
    assert.equal(seasonOf(new Date("2026-03-01T00:00:00Z")), "spring");
  });

  test("the south is half a year away in every month", () => {
    const [north, south] = [seasonsOf2026("north"), seasonsOf2026("south")];
    assert.deepEqual(north, [...south.slice(6), ...south.slice(0, 6)]);
    assert.equal(south[0], "summer");
    assert.deepEqual(seasonsOf2026(), north);
  });
});
