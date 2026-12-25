// `@rivetjs/cdk/camera-tile`: a camera whose last hours are looked through with a finger, that stops where something moved, can be
// covered, and takes a voice while it is held. Behaviour only; `@rivetjs/ui/camera-tile` adds the look.
export { attachCameraTile, cameraNeedlePlace, type CameraTalk, type CameraTileController, type CameraTileOptions, type CameraWords } from "./attach.ts";
export { CAMERA_SLOTS, cameraEventAt, cameraMarks, cameraMotion, cameraNext, type CameraBox, type CameraEvent } from "./track.ts";
