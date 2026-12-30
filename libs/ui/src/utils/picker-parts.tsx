// What the pickers for a date, a range, a time and a color have in common: the button, the small marks in the field and the panel.
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { Button } from "@rivetjs/cdk/button";
import type { PopoverProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { Popover } from "@rivetjs/cdk/popover";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SurfaceVariants } from "../../styles/src/components/surface/index.ts";
import { SurfaceContext } from "../components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "./compose.tsx";
import type { DOMRenderProps } from "./dom.tsx";
import { dom } from "./dom.tsx";
import { hasLiveProp, liveClass, splitLive } from "./live.tsx";
import { portalTheme } from "./portal-theme.ts";

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** The parts that every picker has. */
type SharedPart = "base" | "popover" | "trigger";

/** The small marks in the field, which not every picker has: the icon of the button and the sign between two dates. */
type MarkPart = "rangeSeparator" | "triggerIndicator";

/** What a picker shares with its parts. Empty for parts that stand outside of one. */
export interface Picker {
  /** The classes of the parts, made the first time somebody asks. */
  slots?: () => Record<SharedPart, SlotClass> & Partial<Record<MarkPart, SlotClass>>;
}

/** Connects a picker with the parts inside. */
export const PickerContext = createContext<Picker>({});

/** What the panel tells the parts inside: they stand on a plain surface, whatever is around the picker. */
const PANEL_SURFACE = { variant: "default" as SurfaceVariants["variant"] };

/** Gives the picker or a part its class, ours and the app's together: `pickerClass(local, picker, "trigger")`. */
export function pickerClass<V>(local: { class?: unknown }, picker: Picker, part: SharedPart): string | ((values: V) => string) {
  const ours = picker.slots?.()[part]();
  /** Both classes in one text, ours first. */
  const classOf = () => composeTwRenderProps(local.class as never, ours) as string | ((values: V) => string);
  return liveClass<V>(hasLiveProp(local, ["class"]), classOf);
}

/** Makes the button that opens the panel: `pickerTrigger("date-picker-trigger")`. */
export const pickerTrigger =
  (dataSlot: string) =>
  (props: ButtonProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const picker = useContext(PickerContext);

    return (
      <Button data-slot={dataSlot} {...(rest as object)} class={pickerClass<ButtonRenderProps>(local, picker, "trigger") as never}>
        {local.children as Content}
      </Button>
    );
  };

/** Props of a small mark in the field, whatever element it is drawn as. */
export interface PickerMarkProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** A mark of yours in place of ours, such as another icon or word. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a mark that is drawn as a `span`, together with everything a `span` takes. */
type SpanMarkProps = PickerMarkProps & Omit<JSX.IntrinsicElements["span"], keyof PickerMarkProps>;

/** Makes a small mark, which screen readers skip: `pickerMark("triggerIndicator", "date-picker-trigger-indicator", (own) => own || <Icon />)`. */
export const pickerMark =
  (part: MarkPart, dataSlot: string, drawn: (own: Content | undefined) => Content) =>
  <E extends keyof JSX.IntrinsicElements = "span">(props: PickerMarkProps<E> & JSX.IntrinsicElements[E]): JSX.Element => {
    const [local, rest] = splitLive(props as SpanMarkProps, ["children", "class"]);
    const picker = useContext(PickerContext);

    return (
      <dom.span aria-hidden="true" class={composeSlotClassName(picker.slots?.()[part], local.class)} data-slot={dataSlot} {...(rest as object)}>
        {drawn(local.children)}
      </dom.span>
    );
  };

/** Props of the panel, without the ones that a picker decides itself. */
export interface PickerPanelProps extends Omit<PopoverProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule the control to pick with. */
  children?: Content;
  /**
   * The panel comes out of the picker and goes back into it. `false`: a short fade, as styles alone can do it. Read once.
   * @default true
   */
  isAnimated?: boolean;
}

/** What differs between the panels of the pickers. */
interface PanelSetup {
  /** The name of the panel in the page, such as `date-picker-popover`. */
  dataSlot: string;
  /** How the panel opens and closes, unless the app turned motion off. */
  motion: PopoverProps["motion"];
  /** Where the panel opens when the app says nothing. */
  placement: PopoverProps["placement"];
  /** What the panel opens at, when that is not the button itself. */
  targetRect?: PopoverProps["getTargetRect"];
  /** What stands in the panel when the app puts nothing in. */
  content?: Content;
}

/** Makes the panel: `pickerPanel({ dataSlot: "date-picker-popover", motion: openFromField, placement: "bottom" })`. */
export const pickerPanel =
  (setup: PanelSetup) =>
  (props: PickerPanelProps): JSX.Element => {
    portalTheme();
    const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
    const picker = useContext(PickerContext);
    /** The panel, made inside the provider because JSX makes its elements at once. */
    const content = () => (
      <Popover
        shouldPush
        getTargetRect={setup.targetRect}
        {...(rest as object)}
        class={pickerClass<PopoverRenderProps>(local, picker, "popover") as never}
        data-slot={setup.dataSlot}
        motion={local.isAnimated === false ? undefined : setup.motion}
        placement={local.placement ?? setup.placement}
      >
        {local.children ?? setup.content}
      </Popover>
    );

    return (
      <Provider token={SurfaceContext} value={PANEL_SURFACE}>
        {content()}
      </Provider>
    );
  };
