import type { EnergyFlows, EnergyMoment } from "@rivetjs/cdk/energy-flow";

import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import type { EnergyFlowState } from "./context.ts";
import type { EnergyFlowLabels } from "./labels.ts";

/** What an app passes to `EnergyFlow`: a day of moments, and which of them is now. */
export interface EnergyFlowRootProps extends ElementProps<"div"> {
  /** The day in the order of time, measured and expected, in kilowatts. A place no moment speaks about is not drawn. */
  moments: readonly EnergyMoment[];
  /** Milliseconds since 1970. What is later is expected. */
  now: number;
  /** The moment shown, `null` is now. Change it and the time runs there; leave it out and only a finger moves the time. */
  at?: number | null;
  /** Start of the day shown. @default the first moment */
  from?: number;
  /** End of the day shown. @default the last moment */
  to?: number;
  /** Where the home is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** Whether the home has no grid. */
  isOffGrid?: boolean;
  /** Your own sentence for a moment. @default one of `labels` */
  describe?: (moment: EnergyMoment, flows: EnergyFlows) => string;
  /** The moment somebody looks at, `null` when it is now again. */
  onScrub?: (at: number | null) => void;
  /** Language of numbers and times. @default the nearest I18nProvider */
  locale?: string;
  /** Words in another language, only those you want to change. */
  labels?: Partial<EnergyFlowLabels>;
  /** The parts, in your order, with anything of yours between them. @default Picture, Head, Day and Hours */
  children?: PartChildren<EnergyFlowState>;
}

/** The props the root uses itself. All others go to its element. */
export const OWN_PROPS = [
  "at",
  "children",
  "class",
  "describe",
  "from",
  "isOffGrid",
  "labels",
  "locale",
  "moments",
  "now",
  "onScrub",
  "ref",
  "timeZone",
  "to",
] as const;

/** The props of the root that its helpers read, each one live. */
export type OwnProps = Pick<EnergyFlowRootProps, (typeof OWN_PROPS)[number]>;
