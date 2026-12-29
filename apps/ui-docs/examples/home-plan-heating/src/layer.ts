// Pipes, radiators and the boiler, drawn into the house. `heating.ts` says where the water is.
import type { Box, HomeLayerBrush, HomeThing } from "@rivetjs/cdk/home-plan";
import type { HomePlanLayer } from "@rivetjs/ui/home-plan";

import { GAP } from "./heating.ts";
import type { Heating, Pipe, Radiator } from "./heating.ts";
import { clamp, cut, smooth } from "./pipes.ts";
import { HOUSE } from "./house.ts";

type Color = readonly [number, number, number];
const BOILER: Box = [267, 137, 291, 149];
const DROPS = [3, 13];
const RIB = { color: "rgba(0, 0, 0, 0.2)", width: 0.6 };
const mix = (a: Color, b: Color, share: number): Color => [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * share) as unknown as Color;
const css = (color: Color, share = 1): string => `rgba(${color.map(Math.round).join()}, ${share})`;
const LIGHT = {
  warm: [224, 92, 50],
  half: [226, 168, 138],
  cool: [74, 138, 208],
  still: [170, 170, 180],
  drop: [255, 236, 226],
  metal: [214, 214, 222],
  glow: [238, 128, 78],
} as const satisfies Record<string, Color>;
const DARK = {
  warm: [255, 132, 84],
  half: [196, 138, 122],
  cool: [104, 164, 232],
  still: [92, 92, 104],
  drop: [255, 240, 230],
  metal: [150, 150, 160],
  glow: [255, 126, 66],
} as const satisfies Record<string, Color>;
const lookOf = (brush: HomeLayerBrush): Record<keyof typeof LIGHT, Color> => (brush.isDark ? DARK : LIGHT);

export function createHeatingLayer(heating: Heating, isShown: () => boolean): HomePlanLayer {
  const { zones, pipes, radiators } = heating;
  const farthest = Math.max(...pipes.map((pipe) => pipe.end));
  const roomOf = (id: string) => HOUSE.floors.flatMap((floor) => floor.rooms).find((room) => room.id === id)!;
  let shift = 0;
  /** The pipes grow out of the boiler when the layer comes. */
  const reach = (share: number): number => smooth(share * 1.25) * farthest;

  /** Warmth on the floor, below the pipes. */
  const drawWarmth = (brush: HomeLayerBrush, floor: string | undefined): void => {
    const { pen } = brush;
    const { glow } = lookOf(brush);
    for (const zone of zones) {
      const warmth = heating.warmth(zone);
      if (zone.floor !== floor || warmth < 0.01) continue;
      const [left, top, right, bottom] = roomOf(zone.room).box;
      const fill = (color: string | CanvasGradient): void => {
        pen.fillStyle = color;
        pen.fillRect(left, top, right - left, bottom - top);
      };
      if (zone.coil) fill(css(glow, 0.2 * warmth));
      for (const { box } of zone.radiators) {
        const [x, y] = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
        const light = pen.createRadialGradient(x, y, 4, x, y, 74);
        light.addColorStop(0, css(glow, 0.42 * warmth));
        light.addColorStop(0.45, css(glow, 0.16 * warmth));
        light.addColorStop(1, css(glow, 0));
        fill(light);
      }
    }
  };

  /** Pieces of a coil: warm at its start, cool at its end. */
  const drawCoils = (brush: HomeLayerBrush, floor: string | undefined, width: number): void => {
    const { warm, half, cool, still, drop } = lookOf(brush);
    const grown = smooth((brush.share - 0.3) / 0.7);
    const flow = heating.flow();
    for (const zone of zones) {
      if (zone.floor !== floor || !zone.coil || !grown) continue;
      const pieces = Math.ceil(zone.long / 26);
      const head = (zone.front - zone.far) / zone.long;
      for (let i = 0; i < pieces; i++) {
        const middle = (i + 0.5) / pieces;
        if (Math.min(middle, 1 - middle) * 2 > grown) continue;
        const heat = middle < head ? Math.max(zone.level, zone.old) : zone.old;
        const water = middle < 0.5 ? mix(warm, half, middle * 2) : mix(half, cool, middle * 2 - 1);
        brush.line(cut(zone.coil, i / pieces, (i + 1) / pieces), { width: width * 0.86, color: css(mix(still, water, smooth(heat * 1.15))) });
      }
      if (zone.isOpen() && flow > 0.004)
        brush.line(cut(zone.coil, 0, clamp(head, 0, 1)), { color: css(drop), width: width * 0.4, dash: DROPS, shift, opacity: flow * 0.8 * grown });
    }
  };

  const drawPipes = (brush: HomeLayerBrush, floor: string | undefined, width: number): void => {
    const { warm, cool, still, drop } = lookOf(brush);
    const far = reach(brush.share);
    const flow = heating.flow();
    for (const pipe of pipes) {
      if (pipe.floor !== floor || pipe.up || far <= pipe.start) continue;
      const seen = clamp((far - pipe.start) / (pipe.end - pipe.start), 0, 1);
      const water = heating.water(pipe);
      const part = (line: Pipe["warm"], from: number, to: number, color: Color): void => brush.line(cut(line, from, to), { width, color: css(color) });
      part(pipe.cool, 0, seen, mix(still, cool, water.cool));
      if (water.level > water.cool) part(pipe.cool, water.tail, seen, mix(still, cool, water.level));
      part(pipe.warm, 0, seen, mix(still, warm, water.warm));
      if (water.level > water.warm) part(pipe.warm, 0, Math.min(water.head, seen), mix(still, warm, water.level));
      if (flow < 0.004 || seen < 1 || !pipe.zones.some((zone) => zone.isOpen())) continue;
      const drops = { color: css(drop), width: width * 0.42, dash: DROPS, opacity: flow * 0.85 };
      brush.line(water.warm > 0.5 ? pipe.warm : cut(pipe.warm, 0, water.head), { ...drops, shift });
      if (water.cool > 0.5) brush.line(pipe.cool, { ...drops, shift: -shift });
    }
  };

  /** Between two floors. */
  const drawRiser = (pipe: Pipe, brush: HomeLayerBrush): void => {
    const { warm, cool, still } = lookOf(brush);
    const seen = clamp((reach(brush.share) - pipe.start) / (pipe.end - pipe.start), 0, 1);
    if (!seen || brush.up < 0.02) return;
    const [x, y] = pipe.up!.at;
    const top = brush.storey * seen;
    const water = heating.water(pipe);
    const rod = (by: number, from: number, to: number, color: Color): void => {
      if (to - from > 0.01)
        brush.line(
          [
            [x + by, y, top * from],
            [x + by, y, top * to],
          ],
          { color: css(color), width: 2.3 },
        );
    };
    rod(GAP, 0, 1, mix(still, cool, water.cool));
    if (water.level > water.cool) rod(GAP, water.tail, 1, mix(still, cool, water.level));
    rod(-GAP, 0, 1, mix(still, warm, water.warm));
    if (water.level > water.warm) rod(-GAP, 0, water.head, mix(still, warm, water.level));
  };

  const drawRadiator = ({ box, start, zone }: Radiator, brush: HomeLayerBrush): void => {
    const { metal, warm } = lookOf(brush);
    const grown = smooth((brush.share - 0.2) / 0.8);
    if (!grown) return;
    const heat = Math.max(zone.old, zone.level * smooth((zone.front - start) / 50));
    const high = 11 * grown;
    const side = brush.box(box, { from: 1.5 * grown, height: high, color: css(mix(metal, warm, 0.88 * heat)) });
    if (brush.up < 0.05) return;
    const [left, top, right, bottom] = box;
    if (right - left > bottom - top)
      for (let x = left + 4; x < right - 1; x += 4)
        brush.line(
          [
            [x, side.y, 2.6 * grown],
            [x, side.y, high - 1.2],
          ],
          RIB,
        );
    else if (side.hasX)
      for (let y = top + 4; y < bottom - 1; y += 4)
        brush.line(
          [
            [side.x, y, 2.6 * grown],
            [side.x, y, high - 1.2],
          ],
          RIB,
        );
  };

  /** With a small window for the flame. */
  const drawBoiler = (brush: HomeLayerBrush): void => {
    const { metal, warm } = lookOf(brush);
    const high = 27 * smooth(brush.share * 1.4);
    if (!high) return;
    const { y } = brush.box(BOILER, { height: high, color: css(metal) });
    const middle = (BOILER[0] + BOILER[2]) / 2;
    const burn = heating.burn();
    if (brush.up < 0.05) return;
    const face = (points: readonly (readonly [number, number])[], color: string): void =>
      brush.face(
        points.map(([x, up]) => [middle + x, y, high * up] as const),
        color,
      );
    face(
      [
        [-5, 0.3],
        [5, 0.3],
        [5, 0.62],
        [-5, 0.62],
      ],
      css(mix([70, 70, 80], warm, burn)),
    );
    if (burn > 0.02)
      face(
        [
          [-2.6, 0.33],
          [2.6, 0.33],
          [1.4, 0.46],
          [0, 0.57],
          [-1.8, 0.44],
        ],
        css([255, 226, 170], burn),
      );
  };

  const things: HomeThing[] = [
    ...radiators.map((radiator): HomeThing => ({
      box: radiator.box,
      room: radiator.zone.room,
      height: 11,
      label: () => `Radiator, ${roomOf(radiator.zone.room).name}, ${radiator.zone.isShut() ? "off" : "on"}`,
      onPress({ room, openRoom }) {
        if (room === radiator.zone.room) heating.shut(radiator.zone);
        else openRoom(radiator.zone.room);
      },
      draw: (brush) => drawRadiator(radiator, brush),
    })),
    ...pipes.flatMap((pipe): HomeThing[] => {
      if (!pipe.up) return [];
      const { at, room } = pipe.up;
      return [{ box: [at[0] - 3, at[1] - 1, at[0] + 3, at[1] + 1], room, draw: (brush) => drawRiser(pipe, brush) }];
    }),
    {
      box: BOILER,
      room: "utility",
      height: 27,
      label: () => `Boiler, ${heating.isOff() ? "off" : "on"}`,
      onPress({ room, openRoom }) {
        if (room === "utility") heating.switchOff();
        else openRoom("utility");
      },
      draw: drawBoiler,
    },
  ];

  return {
    things,
    isShown,
    isAlone: true,
    frame(seconds) {
      const flow = heating.flow();
      shift = (shift + seconds * 34 * flow) % 16;
      return isShown() && flow > 0.004;
    },
    floor(brush, floor) {
      // Read, so that a step of the water draws again.
      heating.steps();
      const width = Math.max(2.3, 1.7 / brush.scale);
      drawWarmth(brush, floor.id);
      drawCoils(brush, floor.id, width);
      drawPipes(brush, floor.id, width);
    },
  };
}
