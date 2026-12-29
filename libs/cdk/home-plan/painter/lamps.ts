import { colorAlong, mixRgb } from "../../light-tone/tone.ts";
import type { Rgb } from "../../light-tone/tone.ts";
import { css, times, WHITE } from "../colors.ts";
import { lampHeight } from "../devices.ts";
import { roomAt } from "../plan.ts";
import type { HomeLamp, HomePlanShape } from "../plan.ts";
import { DOT, drawPulse } from "./marks.ts";
import type { PaintTools } from "./painter.ts";
import { strokeLine } from "./shapes.ts";
import { topUnder } from "./things.ts";
import type { Thing } from "./things.ts";

/** The lamps of a plan as things, and what is seen of their light from outside. */
export interface LampThings {
  /** Every lamp with its wire or its foot, in the order of the plan. */
  readonly things: readonly Thing[];
  /** How bright the brightest lamp in these rooms is, 0 to 1. */
  lightIn(rooms: readonly string[]): number;
}

/** Turns the lamps of a plan into things that draw themselves: a dot, and what it hangs on or stands on. */
export function createLamps(plan: HomePlanShape, tools: PaintTools): LampThings {
  const { camera, frame, light } = tools;
  const lamps = plan.lamps ?? [];

  /** Draws the wire a lamp hangs on, or the pole it stands on, from `base` to the lamp. */
  const drawPole = (lamp: HomeLamp, base: number, top: readonly [number, number]): void => {
    const { paint, pen, standing } = frame;
    const isStanding = lamp.kind === "floor" || lamp.kind === "desk";
    pen.strokeStyle = isStanding ? css(paint.cap) : css(paint.ink, paint.wireShare);
    pen.lineWidth = (lamp.kind === "floor" ? 1.4 : 0.8) * camera.scale;
    strokeLine(pen, camera.at(...lamp.at, base * standing), top);
  };

  /** The color of the dot of a lamp that is on. */
  const dotColor = (colors: readonly Rgb[] | undefined): string => {
    const { dark, dot } = frame.paint;
    const own = colors && colorAlong(colors, 0.5);
    return css(own ? mixRgb(times(own, 0.84), mixRgb(own, WHITE, 0.35), dark) : dot);
  };

  /** The color of the ring around a lamp that answers. */
  const ringOf = (isOn: boolean, dot: string): string => (isOn ? dot : css(frame.paint.off));

  /** Draws a lamp as bright as it is now. A drawing of the app that wants the home for itself makes it fade. */
  const drawLamp = (lamp: HomeLamp, base: number): void => {
    const { now, paint, pen, standing } = frame;
    const { level, colors, isAsked, isLost } = now.lamps[lamp.id]!;
    const strength = (pen.globalAlpha *= 1 - (now.aside ?? 0));
    if (strength < 0.01) return;
    const height = lampHeight(lamp) * standing;
    const spot = camera.at(...lamp.at, height);
    const [x, y] = spot;
    if (height > 1) drawPole(lamp, base, spot);
    const dot = dotColor(colors);
    const isOn = level > 0.01;
    pen.beginPath();
    pen.arc(x, y, DOT * camera.scale, 0, 7);
    pen.fillStyle = css(paint.floor);
    pen.fill();
    if (isOn) {
      pen.globalAlpha = strength * (0.35 + 0.65 * level);
      pen.fillStyle = dot;
      pen.fill();
      pen.globalAlpha = strength;
    }
    pen.lineWidth = 1.3 * camera.scale;
    pen.strokeStyle = isLost ? css(paint.lost) : ringOf(isOn, dot);
    pen.stroke();
    if (isAsked) drawPulse(tools, x, y, 1);
  };

  const things = lamps.map((lamp): Thing => {
    const [x, y] = lamp.at;
    const room = roomAt(plan, x, y);
    const isHanging = lamp.kind === "ceiling" || !lamp.kind;
    const base = isHanging ? 0 : topUnder(plan.furniture ?? [], x, y);
    return {
      rooms: room ? [room.id] : [],
      ground: [x - 1, y - 1, x + 1, y + 1],
      /** Draws the lamp as bright as it is now. */
      draw: () => drawLamp(lamp, base),
    };
  });

  const lampThings: LampThings = {
    things,
    lightIn(rooms) {
      let brightest = 0;
      for (let n = 0; n < things.length; n++) {
        if (things[n]!.rooms.some((room) => rooms.includes(room)))
          brightest = Math.max(brightest, light.power[n]!);
      }
      return brightest;
    },
  };
  return lampThings;
}
