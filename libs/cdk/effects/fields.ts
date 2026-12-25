// The light of the attachable effects. Each field answers one question per cell: how bright here?
import type { EffectField, EffectFrame } from "./cells.ts";
import { fraction, TAU } from "./loop.ts";

/** Soft bump of half-width `w` (in turns) around `c` on a circle. */
function hump(a: number, c: number, w: number): number {
  let d = Math.abs(a - c);
  if (d > 0.5) d = 1 - d;
  if (d >= w) return 0;
  const k = Math.cos(((d / w) * Math.PI) / 2);
  return k * k;
}

const pulseOf = (time: number) => 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(time * 1.9), 1.5);

const PLACES = 128;
/** Slow unevenness (-1 to 1) around a closed edge, one value per place. Three waves whose speeds share no common period, so the
 *  pattern does not come back; the start differs per layer, so two effects side by side never move together. */
function unevenness(): (time: number) => (position: number) => number {
  const seed = Math.random() * 100;
  const values = new Float32Array(PLACES);
  const read = (position: number) => values[(fraction(position) * PLACES) | 0]!;
  return (time) => {
    for (let i = 0; i < PLACES; i++) {
      const a = (i / PLACES) * TAU;
      values[i] =
        0.5 * Math.sin(a * 2 + time * 0.53 + seed) + 0.3 * Math.sin(a * 3 - time * 0.37 + seed * 2.1) + 0.2 * Math.sin(a * 5 + time * 0.71 + seed * 3.7);
    }
    return read;
  };
}

/** Light that travels along the edge. `rotate`: two heads chase each other; `pulse`: the whole edge breathes; `voice`: bands
 *  mirrored around the sides; `none`: an even rim. */
export const beamField: EffectField = () => {
  let light: (position: number) => number = () => 0;
  const glowAt = unevenness();
  const depthAt = unevenness();
  const phase = Math.random() * TAU;
  return {
    origin: "edge",
    // Where the widest tail at its deepest place falls under 1 %.
    reach: (size, soft) => 95 * size * (soft ? 1 : 0.62) + 2,
    start(frame) {
      const { motion, active, tone, turn } = frame;
      const pulse = pulseOf(frame.time);
      const spread =
        ((motion.voice * (0.55 + 1.2 * frame.level) + motion.pulse * (0.6 + 0.5 * pulse) + motion.rotate + motion.none) / weight(frame)) *
        (0.35 + 0.65 * Math.min(1, frame.height / 110)) *
        (frame.soft ? 1 : 0.62) *
        frame.size *
        (frame.dark ? 1 : 0.8) *
        (0.5 + 0.5 * active);
      // Nothing alive moves evenly: the heads speed up and slow down, each in its own time, and grow and shrink on the way.
      const { time } = frame;
      const head = fraction(turn + 0.045 * Math.sin(time * 0.9 + phase) + 0.025 * Math.sin(time * 0.53));
      const tail = fraction(turn + 0.5 + 0.05 * Math.sin(time * 0.67 + phase * 2) + 0.03 * Math.sin(time * 1.13));
      const headWidth = (0.05 + 0.15 * active) * (1 + 0.28 * Math.sin(time * 0.71 + phase));
      const tailWidth = (0.04 + 0.11 * active) * (1 + 0.35 * Math.sin(time * 0.47 + phase * 3));
      const near = -1 / (6 * spread);
      const far = -1 / (13 * spread);
      const plain = 1 - tone;
      const uneven = plain * (1 - motion.none / weight(frame));
      const glow = glowAt(time);
      const depth = depthAt(time * 1.3);
      const drift = turn * (0.6 + 0.4 * motion.rotate);
      light = (position) => {
        let e = motion.none * 0.75 + motion.pulse * pulse;
        if (motion.rotate > 0.004) e += motion.rotate * (hump(position, head, headWidth) + 0.8 * hump(position, tail, tailWidth));
        if (motion.voice > 0.004) e += motion.voice * (0.18 + 1.1 * frame.band(1 - Math.abs(2 * fraction(position + 0.25) - 1)));
        frame.hue = position + drift;
        return (e * plain * (1 + 0.4 * uneven * glow(position)) + 0.85 * tone) * active;
      };
      return (distance, position) => {
        const e = light(position);
        if (e < 0.004) return 0;
        const d = distance / (1 + 0.4 * uneven * depth(position));
        return e * (0.6 * Math.exp(d * near) + 0.34 * Math.exp(d * far));
      };
    },
    rim: () => light,
  };
};

/** Light rising from the bottom edge. Thinking: one crest sweeps from side to side. */
export const auroraField: EffectField = () => {
  const heightAt = unevenness();
  return {
    origin: "bottom",
    start(frame) {
      const { motion, thinking, active, time, height, size } = frame;
      const calm = 1 - thinking;
      const pulse = 0.75 * pulseOf(time);
      const crest = 0.5 + 0.42 * Math.sin(time * 2.1);
      const drift = 0.2 + motion.rotate * time * 0.05;
      const total = weight(frame);
      const uneven = heightAt(time);
      return (distance, position) => {
        let b =
          motion.pulse * pulse +
          (motion.rotate + motion.none) * (0.42 + 0.16 * Math.sin(position * 5 + time * 0.6) + 0.08 * Math.sin(position * 11 - time * 0.9));
        if (motion.voice > 0.004) b += motion.voice * frame.band(position);
        b = Math.max(0, (b / total) * calm * (1 + 0.35 * uneven(position * 0.8)) + thinking * 0.75 * hump(position, crest, 0.26));
        // Loud, the last dots end below the first line of text of a small host.
        const q = distance / height / ((0.12 + 0.42 * b) * size * (0.15 + 0.85 * active));
        if (q > 1.9) return 0;
        frame.hue = position * 0.75 + drift - (frame.soft ? 0 : Math.min(0.3, q * q * 0.2));
        return (0.35 + 0.65 * b) * Math.exp(-q * q * 1.6) * active;
      };
    },
  };
};

/** A mound of dots at the bottom that rises with the voice. */
export const dotsField: EffectField = () => ({
  origin: "bottom",
  start(frame) {
    const { motion, thinking, active, time } = frame;
    const total = weight(frame);
    const amount = (motion.voice * Math.min(1, frame.level * 1.7) + motion.pulse * pulseOf(time) + (motion.rotate + motion.none) * 0.6) / total;
    const middle = 0.5 + 0.32 * Math.sin(time * 0.9) * motion.rotate + 0.36 * Math.sin(time * 2.1) * thinking;
    const width = 0.12 + 0.2 * amount;
    const reach = amount * frame.height * 0.62 * frame.size * active;
    const drift = motion.rotate * time * 0.05;
    return (distance, position) => {
      const e = (position - middle) / width;
      if (e > 3 || e < -3) return 0;
      const b = (1 - motion.voice + motion.voice * (0.35 + 0.9 * frame.band(position))) * (0.75 + 0.25 * Math.sin(position * 31 + time * 2.3));
      const top = Math.exp(-e * e) * b * reach + 3 * active;
      if (distance >= top) return 0;
      frame.hue = position * 0.9 + drift;
      // Dots end at a clear outline; soft light runs out to nothing.
      return Math.min(1, (frame.soft ? 1.05 : 1.15) - distance / top) * active;
    };
  },
});

/** A bright line on the bottom edge with a halo. */
export const lineField: EffectField = () => {
  const haloAt = unevenness();
  return {
    origin: "bottom",
    reach: (size, soft) => (soft ? 6 : 4) * size * 6 + 2,
    start(frame) {
      const { motion, thinking, active, time } = frame;
      const total = weight(frame);
      const amount = (motion.voice * Math.min(1, frame.level * 1.7) + motion.pulse * pulseOf(time) + (motion.rotate + motion.none) * 0.6) / total;
      const sweep = Math.max(motion.rotate, thinking);
      const middle = 0.5 + 0.32 * Math.sin(time * 0.9) * motion.rotate * (1 - thinking) + 0.36 * Math.sin(time * 2.1) * thinking;
      const width = (0.12 + 0.26 * amount) * (1 - sweep) + 0.2 * sweep;
      // On a flat host (a chip, a toolbar) the halo shrinks with it instead of filling the inside.
      const halo = -1 / ((frame.soft ? 6 : 4) * frame.size * Math.min(1, frame.height / 64));
      const peak = (0.45 + 0.55 * amount) * active;
      const uneven = haloAt(time * 1.6);
      return (distance, position) => {
        const e = (position - middle) / width;
        if (e > 3 || e < -3) return 0;
        frame.hue = position * 0.9 + 0.02;
        return Math.exp(-e * e) * peak * ((distance < 1.8 ? 1 : 0) + 0.75 * Math.exp((distance * halo) / (1 + 0.45 * uneven(position * 0.9))));
      };
    },
  };
};

/** Sum of the motion weights (1 at rest, slightly off while they blend). */
function weight({ motion }: EffectFrame): number {
  return Math.max(0.2, motion.rotate + motion.pulse + motion.voice + motion.none);
}
