export { attachSensorTile } from "./attach.ts";
export { SENSOR_BOX, sensorCurve, type SensorCurve, type SensorCurveOptions } from "./curve.ts";
export { SENSOR_MARKS, sensorIsOn, sensorMarkHeight, sensorMarks, type SensorEvent } from "./events.ts";
export { sensorReader, type SensorHistory, type SensorPoint } from "./history.ts";
export { sensorLimit, type SensorLevel, type SensorLimit, type SensorStop } from "./limits.ts";
export { createSensorTime, type SensorFollower, type SensorTime } from "./time.ts";
export type { SensorTileController, SensorTileOptions, SensorWords } from "./types.ts";
