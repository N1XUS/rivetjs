import { builtFloors, houseView, houseWhole, stairPart } from "@rivetjs/cdk/home-plan";
import type { HomeHouse } from "@rivetjs/cdk/home-plan";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { HomePicture } from "./home-picture.tsx";
import type { FloorHole, HomePictureProps } from "./home-picture.tsx";

/** What the picture of a house is made of. All of it is read once. */
interface HousePictureProps extends Omit<HomePictureProps, "holes" | "place" | "plan" | "view"> {
  /** The house with all its floors. */
  house: HomeHouse;
  /** Id of the floor that is looked at. */
  floor: string;
  /** Whether all floors are slid apart. */
  isWhole: boolean;
}

/** The first picture of a house: the floor that is looked at over a pale one below it, or all of them slid apart. */
export const HousePicture = (props: HousePictureProps): JSX.Element => {
  const { house, floor, isWhole, id, ...look } = props;
  const floors = builtFloors(house);
  const level = floors.findIndex((one) => one.id === floor);
  const whole = houseWhole(house);
  // In an open room nothing is seen of the floor below.
  const lowest = props.room == null ? Math.max(0, level - 1) : level;
  const seen = isWhole ? floors : floors.slice(lowest, level + 1);
  return (
    <>
      {seen.map((one) => {
        const i = floors.indexOf(one);
        const below = i < level ? "below" : undefined;
        return (
          <HomePicture
            {...look}
            id={`${id}-${one.id}`}
            plan={one}
            place={isWhole ? "apart" : below}
            view={isWhole ? { ...whole, y: whole.y + i * whole.gap } : houseView(house, props.room)}
            holes={holesIn(house, floors[i - 1]?.id)}
          />
        );
      })}
    </>
  );
};

/** Where stairs come up from the floor below, with the five steps that are seen. */
const holesIn = ({ stairs = [] }: HomeHouse, below: string | undefined): FloorHole[] =>
  stairs
    .filter(({ from }) => from === below)
    .map((one) => ({ box: one.box, steps: [0, 1, 2, 3, 4].map((step) => stairPart(one, 8 - step, 0.8)) }));
