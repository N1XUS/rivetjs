// Water on the map of a garden: sprinklers whose reach is the pressure, drops at trees and in beds, ground that gets wet from there
// outwards, rain. It is drawn into `attachHomeMap`; nothing here moves unless water really runs or rain has just begun.
import { reducesMotion } from "../gestures/utils.ts";
import { mixRgb, type Rgb } from "../light-tone/tone.ts";
import { css } from "../home-plan/colors.ts";
import { zoneHeads } from "../home-plan/garden.ts";
import type { HomeMapLook } from "../home-plan/map.ts";
import type { Box, GardenZone, HomePlanShape } from "../home-plan/plan.ts";

/** One zone at this moment. */
export interface WaterState {
  /** Pressure of the water that comes out, 0 to 1. `0`: closed. */
  flow: number;
  /** How much of its water it got, 0 to 1. */
  wet: number;
  /** It gets water in this plan. */
  isPlanned: boolean;
  isSelected?: boolean;
  /** Another zone is looked at. */
  isPale?: boolean;
}

export interface WaterScene {
  /** One step. `true` while something moves. */
  step(delta: number): boolean;
  under(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  over(context: CanvasRenderingContext2D, look: HomeMapLook): void;
  /** Rain begins and stops by itself after some seconds; `false` stops it now. */
  rain(isFalling: boolean): void;
}

/** Rain is shown this long, in seconds. */
const RAIN = 3.2;
const DROPS = 46;
/** Always the same for the same number. */
const chance = (n: number): number => {
  const value = Math.sin(n * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
const mix = (a: number, b: number, share: number): number => a + (b - a) * share;
const WHITE: Rgb = [255, 255, 255];

export function createWaterScene(plan: HomePlanShape, stateOf: (zone: string) => WaterState | undefined): WaterScene {
  const { garden } = plan;
  const lot: Box = garden?.lot ?? [0, 0, 1, 1];
  const zones = (garden?.zones ?? []).map((zone: GardenZone, n) => ({
    zone,
    heads: zoneHeads(garden!, zone),
    isSprayed: (zone.kind ?? "lawn") === "lawn" || !!(zone.kind === "trees" && !garden!.trees?.length),
    n,
    flow: 0,
    wet: 0,
    planned: 0,
    isFirst: true,
  }));
  let time = 0;
  let rainLeft = 0;
  let rainShare = 0;

  const trace = (pen: CanvasRenderingContext2D, [a, b, c, d]: Box): void => {
    pen.beginPath();
    pen.roundRect(a, b, c - a, d - b, 10);
  };

  return {
    rain(isFalling) {
      rainLeft = isFalling && !reducesMotion() ? RAIN : 0;
    },
    step(delta) {
      let isBusy = false;
      const near = (from: number, to: number, pace: number): number => {
        if (reducesMotion() || Math.abs(to - from) < 0.004) return to;
        isBusy = true;
        return from + (to - from) * (1 - Math.exp(-delta * pace));
      };
      for (const one of zones) {
        const state = stateOf(one.zone.id);
        const goals = [state?.flow ?? 0, state?.wet ?? 0, Number(state?.isPlanned ?? false)] as const;
        if (one.isFirst) [one.flow, one.wet, one.planned] = goals;
        one.isFirst = false;
        one.flow = near(one.flow, goals[0], 5);
        one.wet = near(one.wet, goals[1], 7);
        one.planned = near(one.planned, goals[2], 10);
        // Water that runs is seen running.
        if (one.flow > 0.01 && !reducesMotion()) isBusy = true;
      }
      rainLeft = Math.max(0, rainLeft - delta);
      rainShare = near(rainShare, rainLeft > 0 ? 1 : 0, 6);
      if (rainLeft > 0) isBusy = true;
      if (isBusy) time += delta;
      return isBusy;
    },
    under(pen, { isDark, garden: paint, one: pixel, accent, home }) {
      const { water } = paint;
      for (const { zone, heads, isSprayed, flow, wet, planned } of zones) {
        const state = stateOf(zone.id);
        const pale = state?.isPale ? 0.4 : 1;
        pen.save();
        trace(pen, zone.box);
        pen.clip();
        if (wet > 0.002) {
          pen.globalAlpha = pale * (isDark ? 0.46 : 0.34) * Math.min(1, wet * 8);
          pen.fillStyle = css(water);
          pen.beginPath();
          const size = 0.3 + 0.95 * Math.sqrt(wet);
          heads.forEach(([x, y, reach], i) => {
            pen.moveTo(x + reach * size, y);
            for (let n = 0; n <= 36; n++) {
              const turn = (n / 36) * Math.PI * 2;
              const far = reach * size * (1 + 0.07 * Math.sin(turn * 3 + i * 2) + 0.05 * Math.sin(turn * 5 + i));
              pen.lineTo(x + Math.cos(turn) * far, y + Math.sin(turn) * far);
            }
          });
          pen.fill();
        }
        if (flow > 0.01 && !isSprayed) {
          pen.strokeStyle = css(isDark ? mixRgb(water, WHITE, 0.7) : WHITE);
          pen.lineWidth = 1.4 * pixel;
          heads.forEach(([x, y, reach], i) => {
            for (let n = 0; n < 2; n++) {
              const share = (time / 1.5 + chance(i + 1) + n / 2) % 1;
              pen.globalAlpha = flow * (1 - share) * 0.95;
              pen.beginPath();
              pen.arc(x, y, 3 + share * reach * 0.62 * (0.5 + flow * 0.5), 0, 7);
              pen.stroke();
            }
          });
        }
        pen.restore();
        const isMarked = state?.isSelected || flow > 0.01;
        if (!isMarked && planned <= 0.01) continue;
        pen.globalAlpha = isMarked ? 1 : planned * pale;
        pen.strokeStyle = css(isMarked ? accent : mixRgb(accent, home.card, 0.58));
        pen.lineWidth = (isMarked ? 2.2 : 1.6) * pixel;
        trace(pen, zone.box);
        pen.stroke();
        pen.globalAlpha = 1;
      }
      if (rainShare <= 0.01) return;
      pen.strokeStyle = css(mixRgb(water, WHITE, isDark ? 0.5 : 0.1));
      pen.lineWidth = pixel;
      for (let i = 0; i < DROPS; i++) {
        const [turn, share] = drop(i);
        if (share < 0.6) continue;
        const wide = (share - 0.6) / 0.4;
        pen.globalAlpha = rainShare * (1 - wide) * 0.8;
        pen.beginPath();
        pen.arc(...landing(i, turn), 1 + wide * 9, 0, 7);
        pen.stroke();
      }
      pen.globalAlpha = 1;
    },
    over(pen, { at, garden: { water }, isDark }) {
      pen.lineCap = "round";
      const jet = css(isDark ? mixRgb(water, WHITE, 0.5) : water);
      for (const { zone, heads, isSprayed, flow } of zones) {
        if (!isSprayed || flow <= 0.01) continue;
        const [a, b, c, d] = zone.box;
        heads.forEach(([x, y, reach], i) => {
          const way = i % 2 ? -1 : 1;
          for (let n = 0; n < 11; n++) {
            const turn = (n / 11) * Math.PI * 2 + time * 1.1 * way + i;
            const [dx, dy] = [Math.cos(turn), Math.sin(turn)];
            // Not over the edge of its lawn.
            const edge = (part: number, low: number, high: number): number => (Math.abs(part) < 0.01 ? 1e3 : (part > 0 ? high : low) / part);
            const far = Math.min(reach * (0.72 + 0.4 * chance(n + i * 13)), edge(dx, a - x, c - x), edge(dy, b - y, d - y)) * flow;
            const high = (9 + 15 * chance(n * 3 + i)) * flow;
            const place = (share: number): [number, number] => {
              const bent = turn + way * 0.34 * share;
              return at(x + Math.cos(bent) * far * share, y + Math.sin(bent) * far * share, 2 + high * 4 * share * (1 - share));
            };
            // Each jet is a row of drops that fly out.
            pen.strokeStyle = jet;
            pen.lineWidth = 1.3;
            for (let k = 0; k < 4; k++) {
              const share = (time * 1.35 + chance(n * 7 + i) + k / 4) % 1;
              const end = Math.min(1, share + 0.13);
              pen.globalAlpha = Math.min(1, flow * 1.4) * (0.85 - 0.55 * share);
              pen.beginPath();
              pen.moveTo(...place(share));
              pen.lineTo(...place((share + end) / 2));
              pen.lineTo(...place(end));
              pen.stroke();
            }
          }
        });
        pen.globalAlpha = 1;
        pen.fillStyle = jet;
        for (const [x, y] of heads) {
          pen.beginPath();
          pen.arc(...at(x, y, 2), 1.8, 0, 7);
          pen.fill();
        }
      }
      if (rainShare <= 0.01) return;
      pen.strokeStyle = jet;
      pen.lineWidth = 1.2;
      for (let i = 0; i < DROPS; i++) {
        const [turn, part] = drop(i);
        const share = part / 0.6;
        if (share > 1) continue;
        const [x, y] = landing(i, turn);
        const z = (1 - share) * 190;
        pen.globalAlpha = rainShare * 0.55 * Math.min(1, share * 4);
        pen.beginPath();
        pen.moveTo(...at(x, y, z + 17));
        pen.lineTo(...at(x, y, z));
        pen.stroke();
      }
    },
  };

  /** Which time a drop falls, and how far this fall is: until 0.6 in the air, then a ring on the ground. */
  function drop(i: number): readonly [number, number] {
    const all = time / 0.62 + chance(i);
    const turn = Math.floor(all);
    return [turn, all - turn];
  }
  function landing(i: number, turn: number): readonly [number, number] {
    return [mix(lot[0] + 8, lot[2] - 8, chance(i * 3 + turn)), mix(lot[1] + 8, lot[3] - 8, chance(i * 5 + turn + 9))];
  }
}
