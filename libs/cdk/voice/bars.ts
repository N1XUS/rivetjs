// Moving bars for a voice: a few bars that show the tone now, or many that show the last seconds. The markup is yours: the
// children of one element are the bars, and each gets `--bar` (height, 0–1) and `--bar-light` (opacity, 0–1). Uses the
// shared frame loop of `../effects`: it draws only on screen, and sleeps when nothing moves.
import { clamp01, prefersStill, startDrawing, stopDrawing, wakeDrawing } from "../effects/loop.ts";
import { simulateVoice } from "./simulate.ts";
import type { VoiceSource } from "./types.ts";

/** What the bars show. Every change eases from the bars as they are. */
export type VoiceBarsState = "idle" | "connecting" | "listening" | "thinking" | "speaking" | "muted";

export interface VoiceBarsOptions {
  state: VoiceBarsState;
  /** Level to follow while `listening` or `speaking`. Without it the bars move on their own. */
  voice?: VoiceSource;
}

/** Up to this many bars show the tone now (low sounds in the middle); more show the last seconds, newest first. */
const TONE_BARS = 8;
/** Seconds one bar of the history stands for. */
const STEP = 0.07;

/** Height and opacity of bar `index` at rest: the first frame on the server, and the still picture for reduced motion. */
export function voiceBarAt(state: VoiceBarsState, index: number, count: number): { height: number; light: number } {
  const middle = count > 1 ? Math.abs((index / (count - 1)) * 2 - 1) : 0;
  switch (state) {
    case "idle":
      return { height: 0.14, light: 0.4 };
    case "muted":
      return { height: 0.1, light: 0.4 };
    case "connecting":
      return { height: round(0.5 - 0.34 * middle), light: round(1 - 0.6 * middle) };
    case "thinking":
      return { height: round(0.36 + 0.14 * Math.sin(index * 1.2)), light: 1 };
    default:
      return { height: round(0.9 - 0.6 * middle * middle), light: 1 };
  }
}

const round = (x: number): number => Math.round(x * 100) / 100;

interface Bars {
  update(options: VoiceBarsOptions): void;
}
const running = new WeakMap<HTMLElement, Bars>();
let ownVoice: VoiceSource | undefined;

/** Starts the bars in `element`, or changes what they show. Its children are the bars. */
export function drawVoiceBars(element: HTMLElement, options: VoiceBarsOptions): void {
  const known = running.get(element);
  if (known) return known.update(options);

  let { state, voice } = options;
  let bars = [...element.children] as HTMLElement[];
  let heights: number[] = [];
  let lights: number[] = [];
  /** Newest first. */
  let past: number[] = [];
  let sinceStep = 0;
  let time = 0;
  /** 0 right after a change of state, then 1: bars start slowly towards the new shape and follow closely once there. */
  let settled = 1;

  const collect = () => {
    bars = [...element.children] as HTMLElement[];
    heights = bars.map((bar, i) => parseFloat(bar.style.getPropertyValue("--bar")) || voiceBarAt(state, i, bars.length).height);
    lights = bars.map((bar, i) => parseFloat(bar.style.getPropertyValue("--bar-light")) || voiceBarAt(state, i, bars.length).light);
    past = bars.map(() => 0);
  };
  collect();

  const write = (i: number, height: number, light: number, force = false) => {
    const style = bars[i]!.style;
    if (force || Math.abs(height - heights[i]!) > 0.0005) style.setProperty("--bar", height.toFixed(3));
    if (force || Math.abs(light - lights[i]!) > 0.0005) style.setProperty("--bar-light", light.toFixed(3));
    heights[i] = height;
    lights[i] = light;
  };

  startDrawing(element, {
    interval: 1000 / 60,
    resize() {},
    draw(delta) {
      const count = bars.length;
      if (element.children.length !== count) collect();
      if (prefersStill()) {
        for (let i = 0; i < bars.length; i++) {
          const still = voiceBarAt(state, i, bars.length);
          write(i, still.height, still.light, true);
        }
        return false;
      }
      time += delta;
      settled = Math.min(1, settled + delta / 0.45);
      const isLive = state === "listening" || state === "speaking";
      const isTone = bars.length <= TONE_BARS;
      const frame = isLive ? (voice ?? (ownVoice ??= simulateVoice()))() : undefined;
      if (!isTone) {
        sinceStep += delta;
        while (sinceStep >= STEP) {
          sinceStep -= STEP;
          past.unshift(frame ? Math.min(1, frame.level * 1.25) : 0);
          past.length = bars.length;
        }
      }
      const follow = 1 - Math.exp(-delta * (5 + 19 * settled));
      let moves = isLive || state === "connecting" || state === "thinking";
      for (let i = 0; i < bars.length; i++) {
        let height: number;
        let light = 1;
        if (state === "connecting") {
          const pulse = Math.max(0, Math.cos(time * 4 - i * (isTone ? 1.2 : 0.35)));
          height = 0.14 + 0.46 * pulse;
          light = 0.4 + 0.6 * pulse;
        } else if (state === "thinking") {
          height = 0.22 + 0.15 * (1 + Math.sin(time * 5 - i * (isTone ? 0.8 : 0.32)));
        } else if (frame && isTone) {
          // Low sounds carry a voice, so they sit in the middle.
          const side = Math.round(Math.abs(i - (bars.length - 1) / 2) * 2);
          const band = frame.bands[Math.min(4, side)] ?? frame.level;
          height = clamp01(0.12 + band * (state === "speaking" ? 1.15 : 0.95));
        } else if (frame) {
          const newer = i ? past[i - 1]! : Math.min(1, frame.level * 1.25);
          height = Math.max(0.08, past[i]! + (newer - past[i]!) * (sinceStep / STEP));
        } else {
          const rest = voiceBarAt(state, i, bars.length);
          height = rest.height;
          light = rest.light;
          if (Math.abs(heights[i]! - height) > 0.004 || Math.abs(lights[i]! - light) > 0.004) moves = true;
        }
        write(i, heights[i]! + (height - heights[i]!) * follow, lights[i]! + (light - lights[i]!) * follow);
      }
      return moves;
    },
  });

  running.set(element, {
    update(next) {
      if (next.state !== state) settled = 0;
      state = next.state;
      voice = next.voice;
      wakeDrawing(element);
    },
  });
}

/** Stops drawing in `element`. The bars stay as they are. */
export function stopVoiceBars(element: HTMLElement): void {
  running.delete(element);
  stopDrawing(element);
}
