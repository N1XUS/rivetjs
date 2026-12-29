import { describe, expect, it } from "vitest";
import { FRAME, createFilmValue, moveAlong, trackOf } from "../app-shell/track.ts";

describe("app-shell track", () => {
  it("ends exactly at the goal and stands still there", () => {
    const value = createFilmValue(0, { precision: 0.05 });
    value.goal = 240;
    const track = trackOf(value);
    expect(track.places[0]).toBe(0);
    expect(track.places.at(-1)).toBe(240);
    expect(track.speeds.at(-1)).toBe(0);
    expect(track.places.length).toBeGreaterThan(15);
  });

  it("has one picture when nothing changes", () => {
    expect(trackOf(createFilmValue(56)).places).toEqual([56]);
  });

  it("ends under the finger that holds it, not at its goal", () => {
    const value = createFilmValue(0);
    value.goal = 1;
    value.pin = 0.4;
    expect(trackOf(value).places.at(-1)).toBe(0.4);
  });

  it("stands still while it waits", () => {
    const value = createFilmValue(0);
    value.goal = 1;
    value.wait = 0.1;
    const { places } = trackOf(value);
    expect(places.slice(0, 6)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(places.at(-1)).toBe(1);
  });

  it("carries its speed on when it turns around halfway", () => {
    const value = createFilmValue(0, { precision: 0.05 });
    value.goal = 240;
    moveAlong(value, trackOf(value), 6 * FRAME);
    const { place, speed } = value;
    expect(place).toBeGreaterThan(20);
    expect(speed).toBeGreaterThan(100);

    value.goal = 0;
    const back = trackOf(value);
    expect(back.places[0]).toBe(place);
    // Still on its way out for a moment: a turn without speed would step back at once.
    expect(back.places[1]).toBeGreaterThan(place);
    expect(back.places.at(-1)).toBe(0);
  });
});
