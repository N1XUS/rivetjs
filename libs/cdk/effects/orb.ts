// The voice orb. Six strands around a circle; every state is a set of weights, so listening,
// thinking and speaking melt into each other. The soft look draws the strands as paths, the dot looks sample them per cell.
// Other shapes (`orb-shapes/`) take the same strands and lay them along another outline.
import type { EffectField, EffectFrame } from "./cells.ts";
import { clamp01, rests, spring, TAU } from "./loop.ts";

export type OrbState = "idle" | "listening" | "thinking" | "speaking" | "ended";
const STATES = ["idle", "listening", "thinking", "speaking"] as const;
const REST = [0.3, 0.25, 0.25, 0.15];

export interface OrbStrand {
  presence: number;
  x: number;
  y: number;
  radius(angle: number): number;
  width(angle: number): number;
}
/** The orb at one moment. Lengths are shares of its size. */
export interface OrbPose {
  strands: readonly OrbStrand[];
  /** Radius of the quiet circle. */
  base: number;
  /** How loud the answer is, 0 to 1; 0 while nobody speaks. */
  voice: number;
}

/** Draws the strands along something else than a circle. */
export interface OrbFigure {
  /** The circle, at rest: the orb draws itself. */
  readonly isCircle: boolean;
  /** Moves on by `delta` seconds; `true` while a change runs. */
  step(time: number, delta: number, still: boolean): boolean;
  /** Soft look: fills the strands with the colour that is set. */
  fill(frame: EffectFrame, pose: OrbPose, canvas: CanvasRenderingContext2D, strength: number): void;
  /** Dot looks: strength of every cell, row by row. */
  light(frame: EffectFrame, pose: OrbPose): Float32Array;
}

export const orbField: EffectField = () => {
  const weights = { idle: [0, 0], listening: [0, 0], thinking: [0, 0], speaking: [0, 0] } as Record<(typeof STATES)[number], [number, number]>;
  let angle = 0;
  let isChanging = false;

  function poseOf(frame: EffectFrame): OrbPose {
    const t = frame.time;
    const I = clamp01(weights.idle[0]);
    const T = clamp01(weights.thinking[0]);
    const Li = clamp01(weights.listening[0]);
    const S = clamp01(weights.speaking[0]);
    const heard = clamp01(Li + S);
    // Nothing on = ended: strands calm down and fatten into a quiet ring.
    const gone = clamp01(2.2 * (1 - Math.max(I, T, Li, S)));
    const loud = Math.min(1, frame.level * 1.6) * (0.75 * Li + 1.1 * S) + 0.1 * (I + T);
    const base =
      0.31 * (0.9 * T + 0.93 * I + (0.95 + 0.07 * loud) * Li + (0.97 + 0.1 * loud) * S + 0.9 * gone * (1 - Math.max(I, T, Li, S))) * (1 - 0.09 * gone);
    const b = REST.map((rest, k) => rest + (frame.band(k / 4) - rest) * heard);
    const out: OrbStrand[] = [];
    for (let i = 0; i < 6; i++) {
      const u = i / 5 - 0.5;
      const far = i === 5;
      const big = i < 2;
      const q = far ? 1.5 : u;
      const k = far ? 0.8 : 1;
      const amp = (0.05 + 0.15 * loud) * (1 - 0.75 * gone);
      const phase = t * ([1.5, -1.1, 0.9, -1.6][i] ?? 0) + i * 1.9;
      const wave = (a: number) =>
        1 +
        amp *
          k *
          ((0.3 + b[0]!) * Math.sin(2 * a + t * 0.7 + q * 1.1) * 0.55 +
            (0.3 + b[1]!) * Math.sin(3 * a - t * 0.9 + q * 1.5) * 0.5 +
            (0.25 + b[2]!) * Math.sin(4 * a + t * 1.2 + q * 1.7) * 0.42 +
            (0.1 + b[3]!) * Math.sin(5 * a - t * 1.6 + q * 2.2) * 0.22) +
        (far ? -0.05 : u * 0.06);
      const waveWidth = (a: number) => (far ? 0.012 : 0.018) + (far ? 0.02 : 0.05) * Math.pow(0.5 + 0.5 * Math.sin(a + t * 0.8 + i * 1.3), 2);
      const ring = (a: number) => 1 + (big ? 0.012 : 0.05) * Math.cos(2 * (a - phase * 0.6)) - (big ? 0 : 0.03);
      const ringWidth = (a: number) =>
        i > 3 ? 0 : big ? 0.03 + 0.085 * Math.pow(0.5 + 0.5 * Math.cos(a - phase), 2) : 0.012 + 0.022 * Math.pow(0.5 + 0.5 * Math.cos(a + phase), 2);
      out.push({
        presence: (i > 3 ? 1 - T : 1) * frame.active * (1 - 0.6 * gone),
        x: Math.cos(phase) * (big ? 0.007 : 0.02) * T,
        y: Math.sin(phase) * (big ? 0.007 : 0.02) * T,
        radius: (a) => base * (wave(a) * (1 - T) + ring(a) * T),
        width: (a) => base * (waveWidth(a) * (1 - T) + ringWidth(a) * T) * frame.size * (1 + 0.35 * gone),
      });
    }
    return { strands: out, base, voice: Math.min(1, frame.level * 1.6) * S };
  }

  return {
    origin: "center",
    step(frame, delta, still) {
      let moving = false;
      for (const state of STATES) {
        const target = frame.state === state ? 1 : 0;
        if (still) weights[state] = [target, 0];
        else spring(weights[state], target, delta, 30);
        if (!rests(weights[state], target)) moving = true;
      }
      isChanging = frame.figure?.step(frame.time, delta, still) ?? false;
      if (isChanging) moving = true;
      angle += frame.delta * (0.1 + clamp01(weights.thinking[0]) + 0.22 * clamp01(weights.speaking[0]));
      return moving;
    },
    // Dots at rest need no more than 30 pictures a second; a shape that pours into another one does.
    interval: () => (isChanging ? 1000 / 60 : 1000 / 30),
    start(frame) {
      const { figure } = frame;
      const turn = angle / TAU;
      if (figure && !figure.isCircle) {
        const light = figure.light(frame, poseOf(frame));
        return (_, position, index) => {
          frame.hue = position + turn;
          return light[index]!;
        };
      }
      // Strands sampled at 128 angles: a cell only looks up its own.
      const table = poseOf(frame)
        .strands.filter((s) => s.presence > 0.01)
        .map((s) => {
          const radii = new Float32Array(129);
          const widths = new Float32Array(129);
          for (let i = 0; i <= 128; i++) {
            const a = (i / 128) * TAU;
            radii[i] = s.radius(a) + s.x * Math.cos(a) + s.y * Math.sin(a);
            widths[i] = -1 / (s.width(a) + 0.004);
          }
          return { radii, widths, presence: s.presence };
        });
      const halo = -1 / (0.045 * frame.size);
      return (distance, position) => {
        const j = (position * 128) | 0;
        let v = 0;
        for (const { radii, widths, presence } of table) {
          const q = Math.abs(distance - radii[j]!);
          v += presence * (0.42 * Math.exp(q * widths[j]!) + 0.05 * Math.exp(q * halo));
        }
        frame.hue = position + turn;
        return v;
      };
    },
    paintSoft(frame, sharp, under) {
      const n = sharp.canvas.width;
      const { dark, table } = frame;
      sharp.clearRect(0, 0, n, n);
      sharp.globalCompositeOperation = dark ? "lighter" : "source-over";
      const fill = sharp.createConicGradient(angle, n / 2, n / 2);
      for (let i = 0; i <= 16; i++) {
        const k = ((i * 16) % 256) * 3;
        fill.addColorStop(i / 16, `rgb(${table[k]! | 0} ${table[k + 1]! | 0} ${table[k + 2]! | 0})`);
      }
      sharp.fillStyle = fill;
      const { figure } = frame;
      const isPlain = !figure || figure.isCircle;
      if (!isPlain) figure.fill(frame, poseOf(frame), sharp, dark ? 0.8 : 0.62);
      for (const s of isPlain ? poseOf(frame).strands : []) {
        if (s.presence < 0.01) continue;
        const path = new Path2D();
        for (const side of [1, -0.25]) {
          for (let i = 0; i <= 120; i++) {
            const a = ((side > 0 ? i : 120 - i) / 120) * TAU;
            const r = (s.radius(a) + s.width(a) * side) * n;
            const x = n * (0.5 + s.x) + Math.cos(a) * r;
            const y = n * (0.5 + s.y) + Math.sin(a) * r;
            if (i) path.lineTo(x, y);
            else path.moveTo(x, y);
          }
          path.closePath();
        }
        sharp.globalAlpha = (dark ? 0.8 : 0.62) * s.presence;
        sharp.fill(path, "evenodd");
      }
      sharp.globalAlpha = 1;
      // Cleared by `styleCells` when the look changes.
      under.canvas.style.filter = "blur(12px)";
      under.clearRect(0, 0, n, n);
      under.globalAlpha = dark ? 1 : 0.8;
      under.drawImage(sharp.canvas, 0, 0);
      if (dark) {
        under.globalCompositeOperation = "lighter";
        under.globalAlpha = 0.8;
        under.drawImage(sharp.canvas, 0, 0);
        under.globalCompositeOperation = "source-over";
      }
      under.globalAlpha = 1;
    },
  };
};
