import { css } from "../colors.ts";
import { homeDevices } from "../devices.ts";
import type { HomePlanShape } from "../plan.ts";
import type { PaintTools } from "./painter.ts";

/** How large the dot of a device is, in units. */
export const DOT = 3.4;
/** How much of the other rooms the card covers while one is open. */
export const VEIL = 0.78;

/** Draws the ring that pulses around a device that was asked. The pen has its color already. */
export function drawPulse({ camera, frame }: PaintTools, x: number, y: number, share: number): void {
  const { pen, now } = frame;
  const strength = pen.globalAlpha;
  pen.globalAlpha = strength * (0.5 + 0.5 * Math.sin(now.time / 90));
  pen.beginPath();
  pen.arc(x, y, 6.4 * camera.scale * share, 0, 7);
  pen.stroke();
  pen.globalAlpha = strength;
}

/**
 * Creates the drawing of the dots on blinds and doors. Both show by their shape how they stand and need a dot only when they were asked
 * or did not answer. It lies over everything else: a wall must not hide that something did not answer.
 */
export function createMarks(plan: HomePlanShape, tools: PaintTools): () => void {
  const { camera, frame } = tools;
  const devices = homeDevices(plan)
    .filter(({ kind }) => kind !== "lamp")
    .map(({ id, at, height, room }) => ({ id, at, height, rooms: room === undefined ? [] : [room] }));

  return () => {
    const { pen, paint, now, standing } = frame;
    for (const { id, at, height, rooms } of devices) {
      const { share, isAsked, isLost } = now.marks[id]!;
      if (share <= 0.01) continue;
      const [x, y] = camera.at(...at, height * standing);
      pen.globalAlpha = Math.min(1, share * 2) * (1 - camera.awayFrom(rooms) * VEIL);
      pen.beginPath();
      pen.arc(x, y, DOT * camera.scale * share, 0, 7);
      pen.fillStyle = css(isLost ? paint.lost : paint.floor);
      pen.fill();
      pen.lineWidth = 1.3 * camera.scale;
      pen.strokeStyle = css(isLost ? paint.lost : paint.off);
      pen.stroke();
      if (isAsked) drawPulse(tools, x, y, share);
    }
    pen.globalAlpha = 1;
  };
}
