// A small house for tests: two floors with two rooms each, stairs from "b" to "d".
import type { HomeFloor, HomeHouse } from "../home-plan/index.tsx";

const walls = [
  [0, 0, 200, 0],
  [0, 100, 200, 100],
  [0, 0, 0, 100],
  [200, 0, 200, 100],
  [100, 0, 100, 100],
] as const;
const DOWN: HomeFloor = {
  id: "down",
  name: "Downstairs",
  rooms: [
    { id: "a", name: "A", box: [0, 0, 100, 100] },
    { id: "b", name: "B", box: [100, 0, 200, 100] },
  ],
  walls,
  doors: [{ id: "door", name: "Door", line: [40, 100, 70, 100] }],
  lamps: [
    { id: "one", name: "One", at: [50, 50], reach: 90 },
    { id: "two", name: "Two", at: [150, 50], reach: 90 },
  ],
  furniture: [{ box: [10, 70, 40, 90], height: 10 }],
};
const UP: HomeFloor = {
  id: "up",
  name: "Upstairs",
  rooms: [
    { id: "c", name: "C", box: [0, 0, 100, 100] },
    { id: "d", name: "D", box: [100, 0, 200, 100] },
  ],
  walls,
  lamps: [{ id: "three", name: "Three", at: [50, 50], reach: 90 }],
};
export const HOUSE: HomeHouse = { floors: [DOWN, UP], stairs: [{ box: [160, 30, 180, 90], from: "down", rooms: ["b", "d"] }] };
