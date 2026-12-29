import { splitMinor } from "@rivetjs/cdk/money";
import { splitBillPose } from "@rivetjs/cdk/split-bill";
import type { SplitBillPose, SplitBillValue } from "@rivetjs/cdk/split-bill";

import type { SplitBillOwnProps } from "./bill-props.ts";
import type { BillWords } from "./bill-words.ts";

/** The bar the server thinks of. It only decides how big the pictures are before the first touch. */
const SERVER_WIDTH = 320;

/** Where nobody pays anything: a person who came later begins here. */
const NOWHERE = splitBillPose([1, 0], SERVER_WIDTH);

/** How one person stands before the browser has touched anything. */
export interface FirstPicture {
  /** Styles of the frame that ends where the part ends. */
  part: SplitBillPose["parts"][number];
  /** Styles of the color inside the frame. */
  fill: SplitBillPose["fills"][number];
  /** Styles of the picture in the middle of the part. */
  photo: SplitBillPose["photos"][number];
  /** Styles of the line before the part. */
  line: Record<"transform" | "opacity", string> & Pick<SplitBillPose["handles"][number], "visibility">;
  /** Whether the line before the part can be moved. */
  isOn: boolean;
  /** Names the line, when somebody takes part before it. */
  label: string | undefined;
  /** Says what both at the line pay. */
  text: string | undefined;
  /** What the person before the line pays. */
  now: number;
  /** What both at the line pay together. */
  max: number;
}

/** Who takes part, and what everybody pays. The lists have one place for each person. */
interface Amounts {
  /** Whether the person takes part. */
  isIn: boolean[];
  /** What the person pays, in the smallest unit. */
  amounts: number[];
}

/** Makes whole amounts that add up to the total. Without a value everybody pays the same. */
function amountsOf(props: SplitBillOwnProps, value: SplitBillValue | undefined): Amounts {
  const { people, total } = props;
  const isIn = people.map(({ id }) => !value || value[id] !== undefined);
  const even = isIn.map((on) => (on ? 1 : 0));
  const weights = value ? people.map(({ id }) => value[id] ?? 0) : even;
  const hasWeight = weights.some((weight) => weight > 0);
  return { isIn, amounts: splitMinor(total, hasWeight ? weights : even) };
}

/** Finds out what the bar shows at first: what everybody pays who takes part. */
export function firstValue(props: SplitBillOwnProps, value: SplitBillValue | undefined): SplitBillValue {
  const { isIn, amounts } = amountsOf(props, value);
  return Object.fromEntries(props.people.flatMap((person, i) => (isIn[i] ? [[person.id, amounts[i]!]] : [])));
}

/** Draws the bar for the server. Returns the lookup for the picture of one person. */
export function drawFirst(
  props: SplitBillOwnProps,
  value: SplitBillValue | undefined,
  { pairText, words }: BillWords,
): (id: string) => FirstPicture {
  const { people, isDisabled } = props;
  const { isIn, amounts } = amountsOf(props, value);
  const pose = splitBillPose(amounts, SERVER_WIDTH);
  const pictures = new Map<string, FirstPicture>();
  let before = -1;
  people.forEach((person, i) => {
    const picture = pictureAt(pose, i);
    if (before >= 0) {
      const [one, beforeAmount, afterAmount] = [people[before]!, amounts[before]!, amounts[i]!];
      picture.isOn = isIn[i]! && !isDisabled;
      picture.label = words("between")(one.name, person.name);
      picture.text = pairText({ before: one.name, beforeAmount, after: person.name, afterAmount });
      picture.now = beforeAmount;
      picture.max = beforeAmount + afterAmount;
    }
    if (isIn[i]) before = i;
    pictures.set(person.id, picture);
  });
  return (id) => pictures.get(id) ?? pictureAt(NOWHERE, 1);
}

/** Takes the styles of one person, with a line that says nothing yet. */
const pictureAt = (pose: SplitBillPose, i: number): FirstPicture => ({
  part: pose.parts[i]!,
  fill: pose.fills[i]!,
  photo: pose.photos[i]!,
  line: { ...pose.handles[i]!, opacity: String(pose.handles[i]!.opacity) },
  isOn: false,
  label: undefined,
  text: undefined,
  now: 0,
  max: 0,
});
