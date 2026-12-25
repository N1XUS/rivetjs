// The first picture of a HomePlan: the flat home as SVG, with its light. It comes with the page and stays until the canvas shows the same.
import { levelOf, homeBounds, homePaint, homeView, lightShape, openPart, LIGHT_FALL, sunShape } from "@rivetjs/cdk/home-plan";
import type { HomePlanColors, HomePlanShape, HomePlanStates, Paint, Point } from "@rivetjs/cdk/home-plan";
import { mixRgb, rgbOf, toneRgb } from "@rivetjs/cdk/light-tone";
import type { Rgb } from "@rivetjs/cdk/light-tone";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

export interface HomePictureProps {
  class: string;
  id: string;
  plan: HomePlanShape;
  states: HomePlanStates;
  colors: HomePlanColors | undefined;
  daylight: number;
  room: string | null | undefined;
}

const WHITE: Rgb = [255, 255, 255];
const rgba = (color: Rgb, share = 1): string => `rgb(${color.map(Math.round).join(" ")} / ${+share.toFixed(3)})`;
/** A color that can be read without a browser. */
export const known = (color: string | undefined): Rgb | undefined => (color && /^\s*(#|rgb|hsl|hsb)/.test(color) ? rgbOf(color) : undefined);
const path = (points: readonly Point[]): string => {
  const steps = points.map((point) => point.map((part) => +part.toFixed(1)).join(" "));
  return `M${steps.filter((step, i) => step !== steps[i - 1]).join("L")}Z`;
};

/** The look on a light and on a dark page; the same twice when the card has a color of its own. */
const paintsOf = (colors: HomePlanColors | undefined): readonly [light: Paint, dark: Paint] => {
  const given = { floor: known(colors?.floor), walls: known(colors?.walls), furniture: known(colors?.furniture), light: known(colors?.light) };
  const card = known(colors?.card);
  return [homePaint(card ?? WHITE, given), homePaint(card ?? [25, 25, 28], given)];
};

export const HomePicture = (props: HomePictureProps): JSX.Element => {
  const { plan, states, id } = props;
  const paints = paintsOf(props.colors);
  /** One color for each of the two; the stylesheet takes the one of the theme. */
  const both = (pick: (paint: Paint) => string): Record<string, string | number> => ({ "--light": pick(paints[0]), "--dark": pick(paints[1]) });
  const view = homeView(plan, props.room);
  const lamps = (plan.lamps ?? []).flatMap((lamp) => {
    const value = states[lamp.id]?.value;
    const level = levelOf(value);
    if (level <= 0.004) return [];
    const tones = typeof value === "object" ? toneRgb(value.tone) : undefined;
    // One gradient cannot fall off and change its color: the middle color stands for all three.
    const color = tones && (tones[1] ?? tones[0]);
    return [{ ...lamp, level, color, shape: path(lightShape(plan.walls, ...lamp.at)) }];
  });
  const suns = [
    ...(plan.windows ?? []).map((line) => ({ line, open: 1 })),
    ...(plan.blinds ?? []).flatMap((blind) => {
      const value = states[blind.id]?.value;
      return blind.windows.map((line) => ({ line, open: value === undefined ? 1 : levelOf(value) }));
    }),
  ];
  const rays = suns.flatMap(({ line, open }) => {
    const sun = props.daylight > 0 ? sunShape(plan, line, open) : undefined;
    return sun ? [{ ...sun, open }] : [];
  });
  const [left, top, right, bottom] = homeBounds(plan);
  const opened = plan.rooms.find((room) => room.id === props.room);
  const boxOf = (box: readonly [number, number, number, number]) => ({ x: box[0], y: box[1], width: box[2] - box[0], height: box[3] - box[1] });
  return (
    <svg
      aria-hidden="true"
      class={props.class}
      data-home-plan-picture=""
      viewBox={`${view.x - view.width / 2} ${view.y - view.height / 2} ${view.width} ${view.height}`}
    >
      <defs>
        {lamps.map((lamp) => (
          <radialGradient id={`${id}-${lamp.id}`} gradientUnits="userSpaceOnUse" cx={lamp.at[0]} cy={lamp.at[1]} r={lamp.reach}>
            {LIGHT_FALL.map(([place, strength]) => (
              <stop
                offset={place}
                style={both((paint) =>
                  rgba(lamp.color ? mixRgb(lamp.color, WHITE, 0.4 * (1 - paint.dark)) : paint.lamp, strength * paint.lampShare * lamp.level ** 0.75),
                )}
              />
            ))}
          </radialGradient>
        ))}
        {rays.map((ray, i) => (
          <>
            <clipPath id={`${id}-in-${i}`}>
              <rect {...boxOf(ray.room.box)} />
            </clipPath>
            <linearGradient id={`${id}-sun-${i}`} gradientUnits="userSpaceOnUse" x1={ray.from[0]} y1={ray.from[1]} x2={ray.to[0]} y2={ray.to[1]}>
              <stop offset="0" style={both((paint) => rgba(paint.sun, paint.sunShare * props.daylight))} />
              <stop offset="1" style={both((paint) => rgba(paint.sun, paint.sunShare * props.daylight * (1 - ray.open * 0.75)))} />
            </linearGradient>
          </>
        ))}
      </defs>
      <g style={both((paint) => rgba(paint.floor))}>
        {plan.rooms.map((room) => (
          <rect {...boxOf(room.box)} />
        ))}
      </g>
      {lamps.map((lamp) => (
        <path d={lamp.shape} fill={`url(#${id}-${lamp.id})`} />
      ))}
      {rays.map((ray, i) => (
        <g clip-path={`url(#${id}-in-${i})`}>
          <path d={path(ray.points)} fill={`url(#${id}-sun-${i})`} />
        </g>
      ))}
      <g style={both((paint) => rgba(paint.ink, paint.inkShare))}>
        {(plan.furniture ?? []).map((piece) => (piece.isOnTop ? null : <rect {...boxOf(piece.box)} rx={piece.corner ?? 4} />))}
      </g>
      <path
        data-line=""
        d={plan.walls.map(([a, b, c, d]) => `M${a} ${b}L${c} ${d}`).join("")}
        stroke-linecap="square"
        stroke-width="4"
        style={both((paint) => rgba(paint.cap))}
      />
      {suns.map(({ line, open }) => {
        const [a, b, c, d] = openPart(line, open);
        return open > 0.01 ? (
          <>
            <path data-line="" d={`M${a} ${b}L${c} ${d}`} stroke-width="4" style={both((paint) => rgba(paint.card))} />
            <path data-line="" d={`M${a} ${b}L${c} ${d}`} stroke-width="1.6" style={both((paint) => rgba(paint.glass))} />
          </>
        ) : null;
      })}
      {(plan.lamps ?? []).map(({ id: lamp, at: [x, y] }) => {
        const state = states[lamp];
        const isLost = !!state?.isUnanswered && state.asked === undefined;
        return levelOf(state?.value) > 0.004 && !isLost ? null : (
          <>
            <circle cx={x} cy={y} r="3.4" style={both((paint) => rgba(paint.floor))} />
            <circle cx={x} cy={y} data-line="" r="3.4" stroke-width="1.3" style={both((paint) => rgba(isLost ? paint.lost : paint.off))} />
          </>
        );
      })}
      {lamps.map((lamp) => {
        const { color } = lamp;
        if (states[lamp.id]?.isUnanswered && states[lamp.id]?.asked === undefined) return null;
        return (
          <circle
            cx={lamp.at[0]}
            cy={lamp.at[1]}
            r="4"
            style={both((paint) => rgba(color ? mixRgb(mixRgb([0, 0, 0], color, 0.84), mixRgb(color, WHITE, 0.35), paint.dark) : paint.dot))}
          />
        );
      })}
      {opened ? (
        <path
          clip-rule="evenodd"
          d={`M${left} ${top}H${right}V${bottom}H${left}ZM${opened.box[0]} ${opened.box[1]}H${opened.box[2]}V${opened.box[3]}H${opened.box[0]}Z`}
          fill-rule="evenodd"
          style={both((paint) => rgba(paint.card, 0.78))}
        />
      ) : null}
    </svg>
  );
};
