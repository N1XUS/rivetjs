import { attachWateringLanes } from "@rivetjs/cdk/watering";
import type { WateringLanes, WateringLanesOptions } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";

import type { Evening, EveningProps } from "./evening.ts";
import type { FormatProps, Formats } from "./formats.ts";

/** What the axis needs from the component, besides the props. */
export interface TimeAxisParts {
  /** Finds the element of the axis, if the page shows one. */
  findElement: () => HTMLElement | undefined;
  /** The plan, which people change on the axis. */
  evening: Evening;
  /** How the times under the axis are written. */
  formats: Formats;
  /** The most minutes a zone may get. */
  most: () => number;
  /** Called when a zone was pressed, or Enter on it. */
  onOpen: (zone: string) => void;
  /** Called with what a finger or a key is at, and with `null` some time after it. */
  onHold: NonNullable<WateringLanesOptions["onHold"]>;
}

/** The zones and the pump on one axis of time, which people pull. */
export interface TimeAxis {
  /** The behaviour of the axis, attached when it is needed first. */
  lanes(): WateringLanes | undefined;
  /** Draws the axis again when what it shows has changed. Tracks all of that. */
  follow(): void;
  /** Takes a piece of the axis that has just come to the page. */
  join(): void;
  /** Lets go of the axis and its listeners. */
  destroy(): void;
}

/** Connects the lanes of the cdk with the component. Until something happens the page shows the first picture. */
export function createTimeAxis(props: EveningProps & FormatProps, parts: TimeAxisParts): TimeAxis {
  const { evening, findElement, formats, most, onHold, onOpen } = parts;
  /** Reads all that the axis is drawn from. */
  const read = () => ({
    zones: props.zones,
    settings: props.settings,
    progress: evening.progress(),
    startsAt: props.startsAt,
    locale: formats.locale(),
    timeZone: props.timeZone,
  });
  let shown = untrack(read);
  let lanes: WateringLanes | undefined;
  /** What the lanes are attached to: a layout may take the axis away and bring another one. */
  let attachedTo: HTMLElement | undefined;

  const options: WateringLanesOptions = {
    get zones() {
      return shown.zones;
    },
    get settings() {
      return shown.settings;
    },
    get progress() {
      return shown.progress;
    },
    get isLocked() {
      return untrack(evening.isLocked);
    },
    get most() {
      return untrack(most);
    },
    time: (minute) => untrack(() => formats.clock(minute)),
    onMinutes: (zone, minutes, isDone) => evening.change(zone, { minutes }, isDone),
    onPump: (pump, isDone) => evening.adjust({ pump }, isDone),
    onOpen,
    onHold,
  };
  /** Attaches the behaviour to the axis that is there now. */
  const attach = (): WateringLanes | undefined => {
    const element = untrack(findElement);
    if (element !== attachedTo) {
      lanes?.destroy();
      lanes = undefined;
      attachedTo = element;
    }
    if (!element) return undefined;
    lanes ??= untrack(() => attachWateringLanes(element, options));
    return lanes;
  };

  const axis: TimeAxis = {
    lanes: attach,
    follow() {
      const next = read();
      if (isSame(next, shown)) return;
      // A change that wakes a cold axis finds it as the page showed it.
      const attached = attach();
      shown = next;
      attached?.refresh();
    },
    join: () => attach()?.refresh(),
    destroy: () => lanes?.destroy(),
  };
  return axis;
}

/** Whether every value is the same as before. */
const isSame = <Facts extends object>(one: Facts, other: Facts): boolean =>
  (Object.keys(one) as (keyof Facts)[]).every((name) => one[name] === other[name]);
