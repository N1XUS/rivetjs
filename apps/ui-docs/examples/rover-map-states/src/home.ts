import type { HomePlanShape } from "@rivetjs/cdk/home-plan";

/** Boxes are left, top, right, bottom. A gap between two walls is an open passage. */
export const HOME: HomePlanShape = {
  rooms: [
    { id: "living", name: "Living room", box: [0, 0, 170, 120] },
    { id: "kitchen", name: "Kitchen", box: [170, 0, 280, 120] },
    { id: "hall", name: "Hall", box: [0, 120, 280, 180] },
  ],
  walls: [
    [0, 0, 280, 0],
    [0, 180, 280, 180],
    [0, 0, 0, 180],
    [280, 0, 280, 180],
    [170, 0, 170, 40],
    [170, 80, 170, 120],
    [0, 120, 60, 120],
    [100, 120, 200, 120],
    [235, 120, 280, 120],
  ],
  lamps: [],
  furniture: [{ box: [14, 14, 84, 40], height: 10 }],
};
