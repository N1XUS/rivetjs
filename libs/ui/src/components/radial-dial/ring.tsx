import { markLit, markNear, SWEEP } from "@rivetjs/cdk/radial-dial";
import type { DialMark } from "@rivetjs/cdk/radial-dial";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { radialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
import type { StyleProp } from "../../utils/part-props.ts";
import { useDial } from "./context.ts";

const SLOTS = radialDialVariants();

/** Radius of the labels, on a dial of 288. */
const LABELS = 99;

/** Degrees from the top, for an angle from the first mark. */
const fromTop = (angle: number): number => angle - SWEEP / 2;

/** Whether a mark is long, half long or short. */
const sizeOf = (mark: DialMark): string | undefined => {
  if (mark.isMajor) return "major";
  return mark.isMiddle ? "middle" : undefined;
};

/** The place of a mark and how it looks for the pointer. What is zero is left to the stylesheet. */
const markStyle = (mark: DialMark, pointer: number, gap: number): StyleProp => {
  const near = markNear(mark.angle, pointer);
  const lit = markLit(mark.angle, pointer, gap);
  return {
    "--angle": `${+fromTop(mark.angle).toFixed(3)}deg`,
    ...(near < 0.005 ? {} : { "--near": near.toFixed(2) }),
    ...(lit ? { "--lit": lit.toFixed(2) } : {}),
  };
};

/** The place of a label, on a circle inside the marks. */
const labelStyle = (mark: DialMark): StyleProp => {
  const turn = (fromTop(mark.angle) * Math.PI) / 180;
  return { "--x": (Math.sin(turn) * LABELS).toFixed(2), "--y": (-Math.cos(turn) * LABELS).toFixed(2) };
};

/** The marks, the labels and the handle. From the first touch on the controller writes marks and handle. */
export const RadialDialRing = (): JSX.Element => {
  const { scale } = useDial("RadialDial");
  /** Draws the ring. Again for another scale only, never for another value. */
  const ring = (): Content => {
    scale.shape();
    return untrack(() => {
      const { gap, marks, pointer } = scale.marks();
      return (
        <>
          <div aria-hidden="true" class={SLOTS.scale()} data-slot="radial-dial-scale">
            {marks.map((mark) => (
              <span
                class={SLOTS.mark()}
                data-at={mark.index}
                data-dial-mark=""
                data-size={sizeOf(mark)}
                style={markStyle(mark, pointer, gap)}
              />
            ))}
            {marks
              .filter((mark) => mark.isMajor)
              .map((mark) => (
                <span class={SLOTS.label()} style={labelStyle(mark)}>
                  {scale.label(mark.value)}
                </span>
              ))}
          </div>
          <div aria-hidden="true" class={SLOTS.disc()} data-slot="radial-dial-disc">
            <div
              class={SLOTS.handle()}
              data-dial-knob=""
              data-slot="radial-dial-handle"
              style={{ transform: `rotate(${+fromTop(pointer).toFixed(3)}deg)` }}
            />
          </div>
        </>
      );
    });
  };
  return <>{ring()}</>;
};
