import { clipTo, cornersOf, insideOf } from "../placing.ts";
import { homeBounds } from "../plan.ts";
import { thingShape } from "../layer/thing-shape.ts";
import { thingKey } from "./layers.ts";
import type { HouseLayers } from "./layers.ts";
import type { HouseModel } from "./model.ts";
import type { HouseParts } from "./parts.ts";

/** Cuts a button to nothing, so that nobody hits it. */
const NOWHERE = "inset(50%)";

/** The shapes of the buttons over the picture. */
export interface HouseOutline {
  /** Cuts rooms, things and floors to where they are seen. Only for a house at rest. */
  draw(house: HouseModel, layers: HouseLayers, standing: number): void;
  /** Lets nobody hit them while the camera moves. The focus stays where it is. */
  hide(): void;
}

/** Creates the shapes of the buttons, so that everything is pressed where it is seen. */
export function createHouseOutline({ named }: HouseParts): HouseOutline {
  let isHidden = false;

  /** Cuts the rooms of every floor, and the floors themselves. */
  const drawFloors = ({ floors, painters }: HouseModel): void => {
    floors.forEach((floor, i) => {
      const { at } = painters[i]!;
      for (const { id, box } of floor.rooms) {
        const room = named.room.get(id);
        if (room) clipTo(room, cornersOf(at, insideOf(box)));
      }
      const button = floor.id === undefined ? undefined : named.floor.get(floor.id);
      if (button) clipTo(button, cornersOf(at, insideOf(homeBounds(floor))));
    });
  };

  /** Cuts the things of the layers, each with its whole height. */
  const drawThings = ({ painters }: HouseModel, { things }: HouseLayers, standing: number): void => {
    things.forEach((list, i) => {
      list.forEach(({ thing, level }, k) => {
        const button = named.thing.get(thingKey(i, k));
        if (!button) return;
        const { at } = painters[level]!;
        const top = (thing.height ?? 0) * standing;
        clipTo(button, thingShape([...cornersOf(at, thing.box), ...cornersOf(at, thing.box, top)]));
      });
    });
  };

  const outline: HouseOutline = {
    draw(house, layers, standing) {
      isHidden = false;
      drawFloors(house);
      drawThings(house, layers, standing);
    },
    hide() {
      if (isHidden) return;
      isHidden = true;
      for (const buttons of [named.room, named.floor, named.thing]) {
        for (const button of buttons.values()) button.style.clipPath = NOWHERE;
      }
    },
  };
  return outline;
}
