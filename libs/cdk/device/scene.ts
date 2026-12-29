// A scene: several devices asked for their values, one after another. It is on while the home looks like it, however it came to that.
import { batch, signal, untrack } from "@rivetjs/reactivity";
import { reducesMotion } from "../gestures/utils.ts";
import { isSameValue, type Device } from "./device.ts";

export interface SceneStep {
  /** The device, as a person calls it: "Reading lamp". */
  name: string;
  /** Asks the device. `false` or a rejection: no answer. */
  ask: () => Promise<boolean | void> | boolean | void;
  /** Whether the device stands where the scene wants it, or is on its way there. */
  isMet: () => boolean;
}

/** One dot of a scene. */
export type SceneStepState = "rest" | "asked" | "done" | "unanswered";

export interface Scene {
  readonly name: string;
  readonly steps: () => readonly SceneStepState[];
  /** The scene is running, or the home looks like it. A device that did not answer the last time does not count. */
  readonly isOn: () => boolean;
  readonly isRunning: () => boolean;
  /** How many devices answered. */
  readonly done: () => number;
  /** Names of the devices that did not answer. */
  readonly unanswered: () => readonly string[];
  /** It was on, and somebody changed something since. */
  readonly isChanged: () => boolean;
  /** Asks every device. Resolves when all have answered or failed, with `false` if one did not answer or another scene took over. */
  start(): Promise<boolean>;
  /** Asks the ones again that did not answer. */
  retry(): Promise<boolean>;
}

export interface SceneSet<K extends string> {
  readonly scenes: Readonly<Record<K, Scene>>;
  /** The one that was started last. */
  readonly latest: () => Scene | undefined;
  /** No further device is asked. */
  stop(): void;
}

/** Numbers this close are the same: a lamp that was asked for 60 % may answer 59.8 %. */
const CLOSE = 0.01;
const isClose = (a: unknown, b: unknown): boolean => (typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < CLOSE : isSameValue(a, b));

/** "This device at this value", for a device of `createDevice`. */
export const sceneStep = <T>(
  name: string,
  device: Pick<Device<T>, "wanted" | "ask">,
  value: T,
  isMet: (now: T, wanted: T) => boolean = isClose,
): SceneStep => ({
  name,
  ask: () => device.ask(value),
  isMet: () => isMet(device.wanted(), value),
});

/** Scenes of one home. Starting one stops the one that runs. */
export function createScenes<K extends string>(
  plans: Readonly<Record<K, { name: string; steps: readonly SceneStep[] }>>,
  options: {
    /** From one device to the next, in milliseconds. @default 95 */
    stagger?: number;
  } = {},
): SceneSet<K> {
  const latest = signal<Scene | undefined>(undefined);
  /** Grows with every start, so an older run knows it is over. */
  let turn = 0;
  /** Devices whose turn has not come. */
  const waits = new Set<ReturnType<typeof setTimeout>>();
  /** Ends the run that is on, without waiting for the devices it has asked. */
  let end = (): void => {};
  const halts: (() => void)[] = [];
  const stop = (): void => {
    turn++;
    for (const wait of waits) clearTimeout(wait);
    waits.clear();
    end();
    for (const halt of halts) halt();
  };

  const create = ({ name, steps }: { name: string; steps: readonly SceneStep[] }): Scene => {
    const states = signal<readonly SceneStepState[]>(steps.map(() => "rest"));
    const isRunning = signal(false);
    const wasOn = signal(false);
    const mark = (index: number, state: SceneStepState): void => {
      states.set(untrack(states).map((old, i) => (i === index ? state : old)));
    };
    const looksLikeIt = (): boolean => {
      const now = states();
      let met = 0;
      const isMet = steps.every((step, i) => {
        if (now[i] === "unanswered") return true;
        met++;
        return step.isMet();
      });
      return isMet && met > 0;
    };
    const run = async (which: readonly number[]): Promise<boolean> => {
      stop();
      const mine = turn;
      batch(() => {
        latest.set(scene);
        wasOn.set(false);
        states.set(untrack(states).map((old, i) => (which.includes(i) ? "asked" : old)));
        isRunning.set(true);
      });
      const gap = reducesMotion() ? 0 : (options.stagger ?? 95);
      const answers = which.map(
        (index, order) =>
          new Promise<void>((resolve) => {
            const wait = setTimeout(async () => {
              waits.delete(wait);
              let isOk: boolean;
              try {
                isOk = (await steps[index]!.ask()) !== false;
              } catch {
                isOk = false;
              }
              if (mine === turn) mark(index, isOk ? "done" : "unanswered");
              resolve();
            }, order * gap);
            waits.add(wait);
          }),
      );
      await Promise.race([Promise.all(answers), new Promise<void>((resolve) => (end = resolve))]);
      if (mine !== turn) return false;
      batch(() => {
        isRunning.set(false);
        wasOn.set(true);
      });
      return !untrack(states).includes("unanswered");
    };
    halts.push(() => {
      if (!untrack(isRunning)) return;
      batch(() => {
        isRunning.set(false);
        states.set(steps.map(() => "rest"));
      });
    });
    const scene: Scene = {
      name,
      steps: () => {
        const now = states();
        if (isRunning()) return now;
        const isOn = looksLikeIt();
        return now.map((state) => (!isOn ? "rest" : state === "unanswered" ? state : "done"));
      },
      isOn: () => isRunning() || looksLikeIt(),
      isRunning,
      done: () => states().filter((state) => state === "done").length,
      unanswered: () => {
        const now = states();
        return isRunning() || !looksLikeIt() ? [] : steps.filter((_, i) => now[i] === "unanswered").map((step) => step.name);
      },
      isChanged: () => wasOn() && !isRunning() && !looksLikeIt(),
      start: () => run(steps.map((_, i) => i)),
      retry: () => run(steps.flatMap((_, i) => (untrack(states)[i] === "unanswered" ? [i] : []))),
    };
    return scene;
  };
  const scenes = Object.fromEntries(Object.entries(plans).map(([key, plan]) => [key, create(plan as { name: string; steps: readonly SceneStep[] })]));
  return { scenes: scenes as Record<K, Scene>, latest, stop };
}
