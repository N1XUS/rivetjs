// `@rivetjs/cdk/device`: what is true, what was asked, and what got no answer. The contract of every control of the home set, and scenes
// on top of it. Spec: docs/design/specs/2026-12-24-home-components-design.md.
export { createDevice, deviceFace, isSameValue, wantedOf, type Device, type DeviceFace, type DeviceOptions, type DeviceState } from "./device.ts";
export { createScenes, sceneStep, type Scene, type SceneSet, type SceneStep, type SceneStepState } from "./scene.ts";
