// Ported from HeroUI v3.2.6 packages/react/src/components/switch/switch.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { SwitchFieldRenderProps } from "@rivetjs/cdk/switch";
import { createContext } from "@rivetjs/reactivity";

import type { SwitchVariants } from "../../../styles/src/components/switch/index.ts";
import { switchVariants } from "../../../styles/src/components/switch/index.ts";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `Switch`. */
export interface SwitchContext {
  /** Set inside of a `Switch`: parts outside of one take only the classes of the app. */
  inSwitch?: true;
  /** How large the switch is. */
  size?: SwitchVariants["size"];
  /** What the switch knows of itself, such as on or disabled. */
  state?: SwitchFieldRenderProps;
  /** Only in plain HTML: the attributes of the input. */
  native?: NativeSwitch;
}

/** The attributes of the input in plain HTML. They never change: the browser keeps whether it is on. */
export interface NativeSwitch {
  /** On when the page comes. */
  checked?: true;
  /** Cannot be turned, and the form leaves it out. */
  disabled?: true;
  /** The name under which the form sends it. */
  name?: string;
  /** What the form sends when it is on. */
  value?: string;
  /** The id of the input, for a label outside. */
  id?: string;
  /** What screen readers say, when no text on the page names it. */
  "aria-label"?: string;
  /** The id of the text on the page that names it. */
  "aria-labelledby"?: string;
  /** The id of the text on the page that helps. */
  "aria-describedby"?: string;
  /** The id of a longer explanation on the page. */
  "aria-details"?: string;
}

/** Connects the root with the track, the thumb and the icons inside. */
export const SwitchContext = createContext<SwitchContext>({});

/** The functions that give the class of each part. */
type SwitchSlots = ReturnType<typeof switchVariants>;

/** The classes of all parts for one size, made once. */
const SLOTS: Record<string, SwitchSlots> = {};
/** Gives the classes of all parts for a size, and makes them the first time it is asked. */
export const slotsFor = (size: SwitchVariants["size"]): SwitchSlots =>
  (SLOTS[String(size)] ??= switchVariants({ size }));

/** Gives a part its classes, or `undefined` when it stands outside of a `Switch`. */
export const slotsOf = (context: SwitchContext): SwitchSlots | undefined =>
  context.inSwitch ? slotsFor(context.size) : undefined;
