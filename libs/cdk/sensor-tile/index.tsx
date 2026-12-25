// `@rivetjs/cdk/sensor-tile`: the last day of a sensor on a small tile, read with a finger, several of them at the same moment, and an
// alarm that brings its tile forward. Behaviour only; `@rivetjs/ui/sensor-tile` adds the look.
export { attachSensorTile, type SensorTileController, type SensorTileOptions, type SensorWords } from "./attach.ts";
export {
  SENSOR_BOX,
  SENSOR_MARKS,
  sensorCurve,
  sensorIsOn,
  sensorLimit,
  sensorMarkHeight,
  sensorMarks,
  sensorReader,
  type SensorCurve,
  type SensorCurveOptions,
  type SensorEvent,
  type SensorHistory,
  type SensorLevel,
  type SensorLimit,
  type SensorPoint,
  type SensorStop,
} from "./curve.ts";
export { createSensorTime, type SensorFollower, type SensorTime } from "./time.ts";
