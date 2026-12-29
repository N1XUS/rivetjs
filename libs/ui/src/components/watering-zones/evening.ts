import { wateringMinutes, wateringPicture } from "@rivetjs/cdk/watering";
import type { WateringPlan, WateringProgress, WateringSettings, WateringZone } from "@rivetjs/cdk/watering";
import { computed, signal, untrack } from "@rivetjs/reactivity";

/** The props that say what the evening is, and hear when it is changed. */
export interface EveningProps {
  /** All zones, in the order they get water. `minutes: 0` is off. */
  zones: readonly WateringZone[];
  /** Pause between zones, season and the pump. Without `pump` there is no pressure, and pauses go by time alone. */
  settings: WateringSettings;
  /** What the controller reports. Left out, nothing has begun. */
  progress?: WateringProgress;
  /** Nothing is watered tonight, and why: "8 mm of rain by noon". */
  skip?: {
    /** What the sentence says, such as "8 mm of rain by noon". */
    text: string;
    /** Whether it rains on the map as well. */
    isRain?: boolean;
  };
  /** Minutes were changed: with every minute under a finger, and once more when it is let go. */
  onZonesChange?: (zones: readonly WateringZone[]) => void;
  /** The change is over: send it to the controller now. */
  onZonesChangeEnd?: (zones: readonly WateringZone[]) => void;
  /** Season, pauses or the pump were changed, also while a finger still moves. */
  onSettingsChange?: (settings: WateringSettings) => void;
  /** The change is over: send the settings to the controller now. */
  onSettingsChangeEnd?: (settings: WateringSettings) => void;
}

/** What will happen tonight, and what has happened already. */
export interface Evening {
  /** What the controller reports, for as long as it fits what is planned. */
  progress(): WateringProgress | undefined;
  /** Whether it has begun and is not over: water, a pause, or a rest of the pump. */
  isRunning(): boolean;
  /** Whether minutes cannot be changed: water runs, or the evening is skipped. */
  isLocked(): boolean;
  /** The plan with its pieces on the time axis, and how long the axis is. */
  picture(): ReturnType<typeof wateringPicture>;
  /** What will happen, together with what has happened. */
  plan(): WateringPlan;
  /** Minutes a zone gets tonight, with the season. */
  need(zone: WateringZone): number;
  /** Minutes of all zones together, with the season. */
  total(): number;
  /** The pressure now, in bar. 0 without a pump. */
  pressure(): number;
  /** Finds a zone by its id, if there is one. */
  findZone(id: string | null | undefined): WateringZone | undefined;
  /** Changes a zone. `isDone`: it is not under a finger any more. */
  change(id: string, to: Partial<WateringZone>, isDone?: boolean): void;
  /** Changes season, pauses or the pump. */
  adjust(to: Partial<WateringSettings>, isDone?: boolean): void;
}

const RUNNING = /^(water|pause|rest)$/;

/** Reads the evening from the props. The forecast is `planWatering` of the cdk, a pure function. */
export function createEvening(props: EveningProps): Evening {
  /** Progress of an evening that is over: after a change it does not count for the new one. */
  const old = signal<WateringProgress | undefined>(undefined);
  /** What the controller reports, unless it belongs to the evening before a change. */
  const progress = (): WateringProgress | undefined =>
    props.progress === old() ? undefined : props.progress;
  /** Whether it has begun and is not over. */
  const isRunning = (): boolean => RUNNING.test(progress()?.state ?? "");
  const picture = computed(() =>
    wateringPicture({ zones: props.zones, settings: props.settings, progress: progress() }),
  );
  /** Minutes of a zone, longer or shorter with the season. */
  const need = (zone: WateringZone): number => wateringMinutes(zone, props.settings);
  /** A change after the end is a new evening: what has happened does not count for it. */
  const forgetOld = (): void => {
    if (props.progress && !isRunning()) old.set(props.progress);
  };

  const evening: Evening = {
    progress,
    isRunning,
    isLocked: () => isRunning() || !!props.skip,
    picture,
    plan: () => picture().plan,
    need,
    total: () => props.zones.reduce((sum, zone) => sum + need(zone), 0),
    pressure() {
      const { pump } = props.settings;
      return pump ? (progress()?.pressures?.at(-1)?.[1] ?? pump.full ?? 4) : 0;
    },
    findZone: (id) => props.zones.find((zone) => zone.id === id),
    change(id, to, isDone = true) {
      untrack(() => {
        const next = props.zones.map((zone) => (zone.id === id ? { ...zone, ...to } : zone));
        forgetOld();
        props.onZonesChange?.(next);
        if (isDone) props.onZonesChangeEnd?.(next);
      });
    },
    adjust(to, isDone = true) {
      untrack(() => {
        const next = { ...props.settings, ...to };
        forgetOld();
        props.onSettingsChange?.(next);
        if (isDone) props.onSettingsChangeEnd?.(next);
      });
    },
  };
  return evening;
}
