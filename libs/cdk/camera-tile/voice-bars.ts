import { clamp, reducesMotion } from "../gestures/index.tsx";
import type { CameraParts } from "./parts.ts";
import type { CameraTileOptions } from "./types.ts";

/** Between two values of the voice, in milliseconds. */
const SAMPLE = 60;
/** Height of a bar while nothing is heard, as a share. */
const SILENT = 0.12;

/** Draws the voice into the bars on the button: the newest value in the middle, older ones further out. */
export function createVoiceBars(parts: CameraParts, options: CameraTileOptions) {
  let bars: HTMLElement[] = [];
  let heard: number[] = [];
  let nextSample = 0;
  let frame = 0;

  /** Reads the voice a few times a second and hands it on from bar to bar. */
  const listen = (time: number): void => {
    frame = requestAnimationFrame(listen);
    if (time < nextSample) return;
    nextSample = time + SAMPLE;
    heard = [clamp(options.level!(), 0, 1), ...heard].slice(0, Math.ceil(bars.length / 2));
    bars.forEach((bar, i) => {
      const age = Math.floor(Math.abs(i - (bars.length - 1) / 2));
      bar.style.transform = `scaleY(${(SILENT + (1 - SILENT) * (heard[age] ?? 0)).toFixed(3)})`;
    });
  };

  return {
    /** Starts to listen, unless there is no voice to read or no motion wanted. */
    start(): void {
      heard = [];
      nextSample = 0;
      bars = [...(parts.bars?.children ?? [])] as HTMLElement[];
      if (options.level && bars.length && !reducesMotion()) frame = requestAnimationFrame(listen);
    },

    /** Stops to listen and lets the bars go back to rest. */
    stop(): void {
      cancelAnimationFrame(frame);
      for (const bar of bars) bar.style.transform = "";
    },
  };
}
