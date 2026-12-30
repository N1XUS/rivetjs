// What `Meter` and `ProgressBar` have in common: the number, the ground and the colored bar.
import { createContext, useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "./compose.tsx";
import type { DOMRenderProps } from "./dom.tsx";
import { dom } from "./dom.tsx";
import { splitLive } from "./live.tsx";

/** The value of a bar as the headless part hands it out, each as a function. */
interface BarState {
  /** How far the value is between the smallest and the largest one, in percent. */
  percentage: () => number | undefined;
  /** The value as a text for people, such as "60%". */
  valueText: () => Content;
  /** Whether the end is unknown. Only a `ProgressBar` has it. */
  isIndeterminate?: () => boolean;
}

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** What a bar shares with its parts. Empty for parts that stand outside of one. */
export interface BarContext {
  /** The color of the bar, as the bar says. */
  color?: "accent" | "danger" | "default" | "success" | "warning";
  /** How thick the bar is, as the bar says. */
  size?: "sm" | "md" | "lg";
  /** The value as a share in percent and as a text, all as functions. */
  state?: BarState;
  /** The classes of the parts. Read in the class of a part, so that a new look reaches it. */
  slots?: () => Record<"output" | "track" | "fill", SlotClass>;
}

/** Connects a bar with the parts inside. */
export const BarContext = createContext<BarContext>({});

/** Props of the number above the bar. */
export interface BarOutputProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** A text of yours in place of the number, such as "3 of 5 GB". @default the value, such as "60%" */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the ground that the bar lies on. */
export interface BarTrackProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  /** The `Fill`, which is the bar itself. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the colored bar. */
export interface BarFillProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  /** Content inside of the bar, which grows and shrinks with it. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Styles of yours for the bar. How far it reaches is set by the value. */
  style?: JSX.IntrinsicElements["div"]["style"];
}

/** Props of a part `P` that is drawn as the element `E`, together with everything the element takes. */
export type AsElement<P, E extends keyof JSX.IntrinsicElements> = P & Omit<JSX.IntrinsicElements[E], keyof P>;

/** Makes the number above the end of a bar: `barOutput("meter-output")`. */
export const barOutput =
  (dataSlot: string) =>
  <E extends keyof JSX.IntrinsicElements = "span">(props: BarOutputProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as AsElement<BarOutputProps, "span">, ["children", "class"]);
    const context = useContext(BarContext);

    return (
      <dom.span class={composeSlotClassName(context.slots?.().output, local.class)} data-slot={dataSlot} {...rest}>
        {local.children ?? context.state?.valueText()}
      </dom.span>
    );
  };

/** Makes the ground of a bar over the whole width: `barTrack("meter-track")`. */
export const barTrack =
  (dataSlot: string) =>
  <E extends keyof JSX.IntrinsicElements = "div">(props: BarTrackProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as AsElement<BarTrackProps, "div">, ["class"]);
    const context = useContext(BarContext);

    return <dom.div class={composeSlotClassName(context.slots?.().track, local.class)} data-slot={dataSlot} {...rest} />;
  };

/**
 * Makes the colored bar, which reaches as far as the value: `barFill("meter-fill", "--meter-value")`. The
 * second name is the CSS variable that carries the percentage. It is left out while the end is unknown.
 */
export const barFill =
  (dataSlot: string, valueVariable: `--${string}`) =>
  <E extends keyof JSX.IntrinsicElements = "div">(props: BarFillProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as AsElement<BarFillProps, "div">, ["class", "style"]);
    const context = useContext(BarContext);
    /** How far the bar reaches, `undefined` while nobody knows. */
    const reach = () => (context.state?.isIndeterminate?.() ? undefined : (context.state?.percentage() ?? 0));

    return (
      <dom.div
        class={composeSlotClassName(context.slots?.().fill, local.class)}
        data-slot={dataSlot}
        style={{ ...local.style, [valueVariable]: reach() }}
        {...rest}
      />
    );
  };
