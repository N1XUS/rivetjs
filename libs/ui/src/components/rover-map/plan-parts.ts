import type { GardenZone, HomeMapPlace, HomePlanShape, HomeRoom } from "@rivetjs/cdk/home-plan";

import type { RoverRobot } from "./root-props.ts";

/** A room of the plan, or a zone of its garden. */
export type RoverMapPart = HomeRoom | GardenZone;

/** All zones of the garden, none without a garden. */
const zonesOf = (plan: HomePlanShape): readonly GardenZone[] => plan.garden?.zones ?? [];

/** All rooms of a home, or all zones of its garden. */
export const partsAt = (plan: HomePlanShape, place: HomeMapPlace): readonly RoverMapPart[] =>
  place === "home" ? plan.rooms : zonesOf(plan);

/** Finds a room or a zone by its id. */
export const partOf = (plan: HomePlanShape, id: string | undefined): RoverMapPart | undefined =>
  [...plan.rooms, ...zonesOf(plan)].find((part) => part.id === id);

/** What a robot can do at all, as ids: what the app says, else all rooms, or all zones but beds. */
export const partIdsOf = (plan: HomePlanShape, robot: RoverRobot | undefined): readonly string[] => {
  if (robot?.parts) return robot.parts;
  const isMower = robot?.place === "garden";
  const parts = isMower ? zonesOf(plan).filter(({ kind }) => kind !== "bed") : plan.rooms;
  return parts.map(({ id }) => id);
};
