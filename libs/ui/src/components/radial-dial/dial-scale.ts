import {
  dialAngle,
  dialDigits,
  dialIndex,
  dialMarks,
  dialStepsPerMark,
  dialValue,
  isNarrow,
  SWEEP,
} from "@rivetjs/cdk/radial-dial";
import type { DialMark, DialRange } from "@rivetjs/cdk/radial-dial";
import { computed } from "@rivetjs/reactivity";

import type { OwnProps } from "./root-props.ts";

/** The marks and the pointer, as they stand when the scale is drawn. */
interface ScalePicture {
  /** Every mark, from `min` to `max`. */
  marks: DialMark[];
  /** Degrees from one mark to the next. */
  gap: number;
  /** Where the pointer is, in degrees from the first mark. */
  pointer: number;
}

/** A digit of the number and the room it takes. */
interface NumberPlace {
  /** The digit, or nothing for a place that is empty now. */
  char: string;
  /** Whether half a place is enough for it. */
  isNarrow: boolean;
}

/** The number in the middle, as it stands when it is drawn. */
interface NumberPicture {
  /** As many places as the longer end of the scale needs. */
  places: NumberPlace[];
  /** How many of them are empty, a narrow one counts half. */
  empty: number;
  /** How many places the longer end of the scale needs. */
  widest: number;
  /** The decimals with their separator, or nothing. */
  small: string;
}

/** The scale of a dial and how its values are written. */
export interface DialScale {
  /** Where the scale begins and ends, and its steps. Tracked. */
  range: () => DialRange;
  /** The label of a value on the scale. */
  label: (value: number) => string;
  /** A value as the number in the middle. */
  text: (value: number) => string;
  /** A value as a screen reader says it. */
  spoken: (value: number) => string;
  /** The value of the nearest step, never past an end. Tracked. */
  nearest: (value: number) => number;
  /** Changes when the scale has to be drawn again. Another unit or language shows at its ends. */
  shape: () => string;
  /** The marks and the pointer at the value of now. */
  marks: () => ScalePicture;
  /** The digits and their places at the value of now. */
  number: () => NumberPicture;
}

/** How many decimals the values of a scale have. */
const decimalsOf = (step: number): number => String(step).split(".")[1]?.length ?? 0;

/** Works out everything that is drawn for a value on a scale. The server draws the same. */
export function createDialScale(props: OwnProps, value: () => number, locale: string): DialScale {
  /** Where the scale begins and ends, and its steps. */
  const range = (): DialRange => ({ min: props.min ?? 0, max: props.max ?? 60, step: props.step ?? 1 });
  /** The label of a value on the scale. */
  const label = (at: number): string =>
    props.formatLabel?.(at) ?? at.toLocaleString(locale, { maximumFractionDigits: 10 });
  /** A value as the number in the middle. */
  const text = (at: number): string => {
    if (props.formatValue) return props.formatValue(at);
    const decimals = decimalsOf(range().step);
    return at.toLocaleString(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  };
  /** A value as a screen reader says it. */
  const spoken = (at: number): string =>
    props.valueText?.(at) ?? (props.unit ? `${text(at)} ${props.unit}` : text(at));
  /** The value of the nearest step, never past an end. */
  const nearest = (at: number): number => dialValue(dialIndex(at, range()), range());

  return {
    range,
    label,
    text,
    spoken,
    nearest,
    shape: computed((): string => {
      const { min, max, step } = range();
      const ends = [min, max].flatMap((at) => [label(at), text(at), spoken(at)]);
      return [min, max, step, props.stepsPerMark, props.labelEvery, ...ends].join();
    }),
    marks() {
      const at = range();
      const pointer = dialAngle(dialIndex(value(), at), at);
      const marks = dialMarks(at, props.stepsPerMark ?? dialStepsPerMark(at), props.labelEvery);
      return { marks, pointer, gap: marks[1]?.angle ?? SWEEP };
    },
    number() {
      const at = range();
      const [first, last] = [at.min, at.max].map((end) => dialDigits(text(end), at).whole);
      const widest = last!.length > first!.length ? last! : first!;
      const { small, whole } = dialDigits(text(nearest(value())), at, widest.length);
      const offset = whole.length - widest.length;
      const places = whole.map((char, i) => ({
        char,
        isNarrow: isNarrow(char || (widest[i - offset] ?? "")),
      }));
      const empty = places.reduce((sum, place) => sum + emptyPart(place), 0);
      return { places, empty, widest: widest.length, small };
    },
  } satisfies DialScale;
}

/** How much of a place is empty: nothing, half of it or all. */
const emptyPart = (place: NumberPlace): number => {
  if (place.char) return 0;
  return place.isNarrow ? 0.5 : 1;
};
