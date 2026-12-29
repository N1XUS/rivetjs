// `@rivetjs/cdk/watering`: an evening of watering, forecast before it happens, and the time axis and the map that show it. Behaviour and
// plain data; `@rivetjs/ui/watering-zones` adds the look.
export { attachWateringLanes, knobTransform, wateringDot, type WateringLanes, type WateringLanesOptions } from "./lanes.ts";
export {
  KNOB,
  knobPlaces,
  movePressure,
  PRESSURE_GAP,
  PRESSURE_VIEW,
  pressureLimits,
  pressureLine,
  pressurePath,
  pressurePlace,
  wateringMarks,
  wateringPicture,
  wateringPieces,
  wateringSpan,
  type WateringPicture,
  type WateringPiece,
} from "./picture.ts";
export {
  planWatering,
  pressureAt,
  runWatering,
  startWatering,
  wateringMinutes,
  type WateringOptions,
  type WateringPlan,
  type WateringProgress,
  type WateringPump,
  type WateringSettings,
  type WateringStep,
  type WateringZone,
} from "./plan.ts";
export { createWaterScene, type WaterScene, type WaterState } from "./water.ts";
