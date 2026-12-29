import type { DeviceState } from "../device/index.tsx";
import type { LightValue } from "../light-tone/index.tsx";

/** A lamp: its light, or only how bright it is (0 to 1). A blind: how far it is open (0 to 1). A door: whether it is open. */
export type HomeDeviceValue = LightValue | number | boolean;

/** What is true, what was asked and what got no answer, by the id of the device. */
export type HomePlanStates = Readonly<Record<string, DeviceState<HomeDeviceValue> | undefined>>;

/** How bright a lamp is or how far something is open, 0 to 1, for a value in any form. */
export function levelOf(value: HomeDeviceValue | undefined): number {
  if (value === undefined) return 0;
  return typeof value === "object" ? (value.brightness ?? 1) : Number(value);
}
