import { describe, expect, it } from "vitest";
import { CAMERA_SLOTS, cameraEventAt, cameraMarks, cameraMotion, cameraNext } from "../camera-tile/track.ts";

const events = [{ at: 1000 }, { at: 5000 }, { at: 9000 }];

describe("camera track", () => {
  it("makes a hill at every event, and never nothing", () => {
    const motion = cameraMotion(undefined, events, 0, 10_000);
    expect(motion).toHaveLength(CAMERA_SLOTS);
    expect(Math.min(...motion)).toBeGreaterThan(0);
    const marks = cameraMarks(motion);
    const much = marks.flatMap(({ isMuch }, i) => (isMuch ? [i / CAMERA_SLOTS] : []));
    for (const share of [0.1, 0.5, 0.9]) expect(much.some((at) => Math.abs(at - share) < 0.02)).toBe(true);
    expect(much.length).toBeLessThan(12);
    expect(Math.max(...marks.map(({ height }) => height))).toBeLessThanOrEqual(32);
  });

  it("keeps the loudest moment of a longer recording, and stretches a shorter one", () => {
    const long = Array.from({ length: 1000 }, (_, i) => (i === 501 ? 1 : 0));
    expect(cameraMotion(long, [], 0, 1).filter((much) => much === 1)).toHaveLength(1);
    expect(cameraMotion([0, 1], [], 0, 1).filter(Boolean)).toHaveLength(CAMERA_SLOTS / 2);
  });

  it("finds the nearest event, and the next one on the way", () => {
    expect(cameraEventAt(events, 5400, 500)).toBe(events[1]);
    expect(cameraEventAt(events, 5600, 500)).toBeUndefined();
    expect(cameraNext(events, 9000, -1)).toBe(events[1]);
    expect(cameraNext(events, 2, 1)?.at).toBe(5000);
    expect(cameraNext(events, 9000, 1)).toBeUndefined();
  });
});
