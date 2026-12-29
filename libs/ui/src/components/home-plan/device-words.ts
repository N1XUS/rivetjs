import type { DeviceState } from "@rivetjs/cdk/device";
import { homeDevices, levelOf } from "@rivetjs/cdk/home-plan";
import type {
  HomeDevice,
  HomeDeviceValue,
  HomeFloor,
  HomePlanShape,
  HomePlanStates,
} from "@rivetjs/cdk/home-plan";

import type { HomePlanLabels } from "./labels.ts";
import type { Where } from "./where.ts";

/** The props that decide how devices are put into words. */
export interface DeviceWordProps {
  /** What a screen reader hears after the name of a device. */
  deviceText?: (device: HomeDevice, state: DeviceState<HomeDeviceValue> | undefined) => string;
  /** Under the name of a floor, or of the whole house when there is none. @default how many lights are on */
  floorText?: (floor: HomeFloor | undefined) => string | undefined;
  /** How a share is written. @default a percentage in the language of the page */
  formatPercent?: (share: number) => string;
}

/** What the words about devices are made of. */
interface DeviceWordParts extends Pick<Where, "floors" | "plan"> {
  /** What is known of every device, by its id. */
  states: () => HomePlanStates;
  /** All words, those of the app in place of ours. */
  labels: () => HomePlanLabels;
  /** The language of the page, for percentages. */
  locale: string;
}

/** Devices in words and numbers, for one of them, a floor or the whole home. */
export interface DeviceWords {
  /** How a device is, in words: "80%", "Closed", "No answer". */
  textOf: (device: HomeDevice) => string;
  /** Lamps that are on, of one floor or of the whole home. */
  lights: (floor?: string) => number;
  /** Devices that did not answer, of one floor or of all. */
  unanswered: (floor?: string) => number;
  /** What stands under the name of a floor, or of the whole home. */
  floorTextOf: (floor?: string) => string | undefined;
}

/** Below this share a lamp is off and a door is closed, as on the canvas. */
const ALMOST_NOTHING = 0.004;

/** Creates the words and counts of all devices. */
export function createDeviceWords(props: DeviceWordProps, parts: DeviceWordParts): DeviceWords {
  const { floors, plan, states, labels, locale } = parts;

  /** Writes a share the way of the app or of the page. */
  const percent = (share: number): string =>
    props.formatPercent?.(share) ??
    share.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });

  /** The floors a question is about: one, all of them, or the single plan. */
  const floorsOf = (id?: string): readonly HomePlanShape[] => {
    const all = floors();
    if (!all.length) return [plan()];
    return id === undefined ? all : all.filter((floor) => floor.id === id);
  };
  /** Whether a device did not answer and was not asked again. */
  const isLost = ({ id }: HomeDevice): boolean => {
    const state = states()[id];
    return !!state?.isUnanswered && state.asked === undefined;
  };
  /** The lamps of a floor or of the whole home, on or off. */
  const lamps = (id?: string) => floorsOf(id).flatMap((floor) => floor.lamps ?? []);

  const words: DeviceWords = {
    textOf(device) {
      const state = states()[device.id];
      if (props.deviceText) return props.deviceText(device, state);
      const { closed, off, open, unanswered } = labels();
      if (state?.isUnanswered) return unanswered;
      const level = levelOf(state?.value);
      if (device.kind === "door") return level ? open : closed;
      if (level <= ALMOST_NOTHING) return device.kind === "lamp" ? off : closed;
      return device.kind === "blind" && level > 0.995 ? open : percent(level);
    },
    lights: (floor) => lamps(floor).filter(({ id }) => levelOf(states()[id]?.value) > ALMOST_NOTHING).length,
    unanswered: (floor) => floorsOf(floor).flatMap(homeDevices).filter(isLost).length,
    floorTextOf(id) {
      if (props.floorText) return props.floorText(floors().find((floor) => floor.id === id));
      const lost = id === undefined ? 0 : words.unanswered(id);
      if (lost) return labels().unansweredDevices(lost);
      return lamps(id).length ? labels().lights(words.lights(id)) : undefined;
    },
  };
  return words;
}
