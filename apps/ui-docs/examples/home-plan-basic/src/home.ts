import type { HomePlanShape } from "@rivetjs/cdk/home-plan";

/** One unit is about 3 cm. Boxes are left, top, right, bottom. */
export const HOME: HomePlanShape = {
  rooms: [
    { id: "living", name: "Living room", box: [8, 8, 212, 134] },
    { id: "kitchen", name: "Kitchen", box: [212, 8, 352, 134], labelAt: [226, 96] },
    { id: "bedroom", name: "Bedroom", box: [8, 134, 146, 232], labelAt: [68, 142] },
    { id: "hall", name: "Hall", box: [146, 134, 232, 232], labelAt: [156, 184] },
    { id: "bath", name: "Bathroom", box: [232, 134, 352, 232], labelAt: [244, 190] },
  ],
  // A gap between two walls is an open passage.
  walls: [
    [8, 8, 352, 8],
    [8, 232, 352, 232],
    [8, 8, 8, 232],
    [352, 8, 352, 232],
    [8, 134, 158, 134],
    [188, 134, 352, 134],
    [212, 8, 212, 48],
    [212, 94, 212, 134],
    [146, 134, 146, 174],
    [146, 204, 146, 232],
    [232, 134, 232, 174],
    [232, 204, 232, 232],
  ],
  doors: [{ id: "door", name: "Front door", line: [174, 232, 204, 232] }],
  blinds: [
    {
      id: "livingBlind",
      name: "Blind",
      windows: [
        [36, 8, 84, 8],
        [124, 8, 172, 8],
      ],
    },
    { id: "kitchenBlind", name: "Blind", windows: [[252, 8, 314, 8]] },
    { id: "bedroomBlind", name: "Blind", windows: [[8, 158, 8, 200]] },
  ],
  lamps: [
    { id: "ceiling", name: "Ceiling", at: [108, 70], reach: 185 },
    { id: "floor", name: "Floor lamp", at: [24, 112], reach: 125, kind: "floor" },
    { id: "pendant", name: "Pendant", at: [284, 75], reach: 150, kind: "pendant" },
    { id: "bed", name: "Ceiling", at: [108, 192], reach: 125 },
    { id: "reading", name: "Reading lamp", at: [20, 214], reach: 70, kind: "desk" },
    { id: "hall", name: "Ceiling", at: [189, 176], reach: 95 },
    { id: "bath", name: "Mirror", at: [326, 170], reach: 125, kind: "pendant" },
  ],
  furniture: [
    // Sofa with its back and arms, table, low cupboard
    { box: [34, 100, 120, 124], height: 9, corner: 8 },
    { box: [34, 117, 120, 124], height: 16, corner: 3, isOnTop: true },
    { box: [34, 102, 42, 120], height: 13, corner: 3, isOnTop: true },
    { box: [112, 102, 120, 120], height: 13, corner: 3, isOnTop: true },
    { box: [52, 64, 98, 86], height: 7, corner: 6 },
    { box: [199, 14, 208, 46], height: 8, corner: 3 },
    // Kitchen
    { box: [216, 12, 348, 27], height: 14, corner: 3 },
    { box: [334, 27, 348, 89], height: 14, corner: 3 },
    { box: [258, 58, 306, 82], height: 14, corner: 6 },
    // Bed with its head and two pillows, night table, wardrobe
    { box: [14, 162, 68, 202], height: 8, corner: 6 },
    { box: [14, 162, 18, 202], height: 17, corner: 2, isOnTop: true },
    { box: [19, 166, 32, 181], height: 11, isOnTop: true, shade: 1.12 },
    { box: [19, 184, 32, 199], height: 11, isOnTop: true, shade: 1.12 },
    { box: [14, 206, 27, 221], height: 8 },
    { box: [62, 219, 126, 228], height: 24, corner: 3 },
    // Rug in the hall, bath and basin
    { box: [176, 206, 204, 226], height: 0.6 },
    { box: [294, 204, 346, 226], height: 9, corner: 11 },
    { box: [338, 148, 348, 188], height: 13 },
  ],
};
