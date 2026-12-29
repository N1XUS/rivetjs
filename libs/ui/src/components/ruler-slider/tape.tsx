import { rulerIndex, rulerSpan, rulerValue } from "@rivetjs/cdk/ruler-slider";
import type { RulerRange, RulerSpan } from "@rivetjs/cdk/ruler-slider";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { useRuler } from "./context.ts";
import type { RulerSliderContextValue } from "./context.ts";

const SLOTS = rulerSliderVariants();

/** Marks to each side of the value that the server draws: wider than any phone. */
const AROUND = 40;

/** A place on the ruler: a goal, a range that is good. */
export interface RulerSliderMark {
  /** The value it stands at. */
  at: number;
  /** Where it ends, which makes it a range. */
  to?: number;
  /** In the middle of it: an icon, a word. */
  children?: Content;
  /** Classes of the mark, for a colour of yours. */
  class?: string;
}

/** The first picture of the ruler. From there on the controller writes tape and input. */
export interface FirstPicture {
  /** The values of the ruler at that time. */
  range: RulerRange;
  /** The mark under the needle. Everything on the tape is placed from it. */
  base: number;
  /** The marks around it that are drawn. */
  span: RulerSpan;
  /** The value of the mark under the needle. */
  value: number;
}

/** Decides what the first picture shows, from the value the ruler has now. */
export const firstPicture = ({ range, root, value }: RulerSliderContextValue): FirstPicture =>
  untrack(() => {
    const at = range();
    const base = rulerIndex(value(), at);
    const span = rulerSpan(base - AROUND, base + AROUND, root.labelEvery ?? 5, at);
    return { range: at, base, span, value: rulerValue(base, at) };
  });

/** What the tape is drawn from. */
interface RulerSliderTapeProps {
  /** Where the ruler stands at first. */
  first: FirstPicture;
}

/** The marks and labels of the ruler, and the places the app has marked on it. */
export const RulerSliderTape = ({ first }: RulerSliderTapeProps): JSX.Element => {
  const { label, range, root } = useRuler("RulerSlider.Scale");
  const { base, span } = first;
  /** Where a strip of marks begins and how long it is. CSS turns both into pixels. */
  const strip = (from: number, to: number) => ({
    "data-from": from,
    "data-to": to,
    style: { "--from": String(from - base), "--marks": String(to - from) },
  });
  /** How many marks a value is from the start of the ruler. It need not be on one. */
  const steps = (at: number): number => (at - range().min) / range().step;
  return (
    <div
      class={SLOTS.tape()}
      data-base={base}
      data-ruler-tape=""
      style={{ "--ruler-slider-label-every": String(root.labelEvery ?? 5) }}
    >
      {root.marks?.map((mark) => (
        <div
          class={composeSlotClassName(SLOTS.mark, mark.class)}
          data-range={mark.to === undefined ? undefined : ""}
          data-slot="ruler-slider-mark"
          style={{
            "--at": String(steps(mark.at)),
            "--marks": String(steps(mark.to ?? mark.at) - steps(mark.at)),
            "--first-base": String(base),
          }}
        >
          {mark.children}
        </div>
      ))}
      <div class={SLOTS.minor()} data-ruler-minor="" {...strip(span.from, span.to)} />
      <div
        class={SLOTS.major()}
        data-ruler-major=""
        hidden={span.majorFrom < 0}
        {...strip(span.majorFrom, span.majorTo)}
      />
      {span.labels.map((mark) => (
        <span class={SLOTS.label()} data-ruler-label="" style={{ "--at": String(mark - base) }}>
          {untrack(() => label(rulerValue(mark, first.range)))}
        </span>
      ))}
    </div>
  );
};
