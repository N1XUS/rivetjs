// A home seen from above or standing up, with the light its lamps give. Behaviour only; markup and look are yours (or `HomePlan` of
// `@rivetjs/ui`). Spec: docs/design/specs/2026-12-24-home-components-design.md.
export { attachHomePlan, levelOf, type HomeDeviceValue, type HomePlanController, type HomePlanOptions, type HomePlanStates } from "./attach.ts";
export { homePaint, type HomePlanColorName, type HomePlanColors, type Paint } from "./colors.ts";
export { createHomePainter, type HomeAddition, type HomeBrush, type HomeCamera, type HomeMoment, type HomePainter, type LampLight } from "./draw.ts";
export { bedRows, createGarden, gardenPaint, zoneHeads, type Garden, type GardenColorName, type GardenColors, type GardenPaint } from "./garden.ts";
export {
  attachHomeMap,
  HOME_MAP_MATRIX,
  HOME_MAP_UP,
  homeMapPart,
  homeMapPoint,
  homeMapShape,
  homeMapView,
  type HomeMapController,
  type HomeMapLook,
  type HomeMapOptions,
  type HomeMapPlace,
  type HomeMapView,
} from "./map.ts";
export {
  homeBounds,
  homeDevices,
  homeView,
  lampPoints,
  LIGHT_FALL,
  lightShape,
  openPart,
  outsideOf,
  roomAt,
  sunShape,
  type Box,
  type GardenHead,
  type GardenPlant,
  type GardenShape,
  type GardenZone,
  type HomeBlind,
  type HomeDevice,
  type HomeDeviceKind,
  type HomeDoor,
  type HomeFurniture,
  type HomeLamp,
  type HomePlanShape,
  type HomeRoom,
  type Line,
  type Point,
} from "./plan.ts";
