// Robots that clean a home or mow its garden: their ways as pure functions, and how they look on the map of `@rivetjs/cdk/home-plan`.
// Behaviour only; markup and words are yours (or `RoverMap` of `@rivetjs/ui`). Spec: docs/design/specs/2026-12-24-home-devices-design.md.
export { roverArea, roverAt, roverPath, type RoverMoment, type RoverPath, type RoverPathOptions, type RoverPoint } from "./path.ts";
export { createRoverScene, ROVER_SIZE, ROVER_WIDTH, type RoverScene, type RoverState } from "./scene.ts";
