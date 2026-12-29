import type { HomeHouse } from "@rivetjs/cdk/home-plan";

/** Two floors in the same units, the lowest first: the loft covers only half of the room below. */
export const CABIN: HomeHouse = {
  floors: [
    {
      id: "down",
      name: "Down",
      short: "G",
      rooms: [
        { id: "room", name: "Fireside", box: [8, 8, 168, 172], labelAt: [60, 20] },
        { id: "wash", name: "Shower", box: [168, 8, 244, 86] },
        { id: "porch", name: "Porch", box: [168, 86, 244, 172] },
      ],
      walls: [
        [8, 8, 244, 8],
        [8, 172, 244, 172],
        [8, 8, 8, 172],
        [244, 8, 244, 172],
        [168, 8, 168, 30],
        [168, 58, 168, 104],
        [168, 134, 168, 172],
        [168, 86, 244, 86],
      ],
      doors: [{ id: "cabinDoor", name: "Front door", line: [244, 114, 244, 144] }],
      windows: [
        [8, 30, 8, 80],
        [60, 172, 130, 172],
        [190, 172, 226, 172],
      ],
      blinds: [{ id: "cabinBlind", name: "Blind", windows: [[40, 8, 126, 8]] }],
      lamps: [
        { id: "fire", name: "Fire", at: [146, 78], reach: 130, kind: "desk" },
        { id: "table", name: "Pendant", at: [76, 58], reach: 120, kind: "pendant" },
        { id: "wash", name: "Mirror", at: [206, 44], reach: 80 },
        { id: "porch", name: "Ceiling", at: [206, 128], reach: 80 },
      ],
      furniture: [
        { box: [54, 42, 98, 74], height: 13, corner: 12 },
        { box: [84, 112, 138, 134], height: 9, corner: 7 },
        { box: [84, 127, 138, 134], height: 16, corner: 3, isOnTop: true },
        { box: [152, 64, 165, 94], height: 26, corner: 2 },
        { box: [214, 13, 240, 36], height: 9, corner: 4 },
      ],
    },
    {
      id: "up",
      name: "Loft",
      short: "1",
      rooms: [{ id: "loft", name: "Loft", box: [8, 8, 168, 172], labelAt: [92, 22] }],
      walls: [
        [8, 8, 168, 8],
        [8, 172, 168, 172],
        [8, 8, 8, 172],
        [168, 8, 168, 172],
      ],
      windows: [[66, 172, 124, 172]],
      blinds: [{ id: "loftBlind", name: "Blind", windows: [[50, 8, 124, 8]] }],
      lamps: [
        { id: "loft", name: "Ceiling", at: [96, 92], reach: 140 },
        { id: "loftBed", name: "Reading lamp", at: [152, 38], reach: 70, kind: "desk" },
      ],
      furniture: [
        { box: [104, 54, 162, 108], height: 8, corner: 6 },
        { box: [158, 54, 162, 108], height: 17, corner: 2, isOnTop: true },
        { box: [144, 58, 157, 78], height: 11, isOnTop: true, shade: 1.12 },
        { box: [144, 84, 157, 104], height: 11, isOnTop: true, shade: 1.12 },
        { box: [146, 30, 162, 46], height: 8 },
        { box: [64, 142, 130, 166], height: 10, corner: 4 },
      ],
    },
  ],
  stairs: [{ box: [16, 100, 38, 163], from: "down", rooms: ["room", "loft"] }],
};
