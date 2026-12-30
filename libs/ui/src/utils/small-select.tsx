// What `CellSelect` and `InlineSelect` have in common: the trigger, the value, the icon and the panel of a select without a field around it.
import type { ButtonProps, ButtonRenderProps } from "@rivetjs/cdk/button";
import { Button } from "@rivetjs/cdk/button";
import { attachPanelMotion } from "@rivetjs/cdk/panel-motion";
import type { PopoverProps, PopoverRenderProps } from "@rivetjs/cdk/popover";
import { Popover } from "@rivetjs/cdk/popover";
import type { SelectState, SelectValueProps, SelectValueRenderProps } from "@rivetjs/cdk/select/parts";
import { SelectStateContext, SelectValue } from "@rivetjs/cdk/select/parts";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SurfaceVariants } from "../../styles/src/components/surface/index.ts";
import { SurfaceContext } from "../components/surface/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "./compose.tsx";
import { dom } from "./dom.tsx";
import { hasLiveProp, liveClass, splitLive } from "./live.tsx";
import { ListMotionContext } from "./motion-context.ts";
import { portalTheme } from "./portal-theme.ts";
import { moveValue } from "./value-motion.ts";

/** The class of one part, as `tv` hands it out. */
type SlotClass = (args?: { class?: string }) => string;

/** The parts that both selects have. */
type SharedPart = "base" | "indicator" | "popover" | "trigger" | "value";

/** What a select shares with its parts. Empty for parts that stand outside of one. */
export interface SmallSelect {
  /** Whether the look can change later. Parts then work their class out anew each time. */
  isLive?: boolean;
  /** The classes of the parts for the look the select has now. */
  slots?: () => Record<SharedPart, SlotClass> & Partial<Record<"label", SlotClass>>;
}

/** Connects a select with the parts inside. */
export const SmallSelectContext = createContext<SmallSelect>({});

/** What the panel tells the parts inside: they stand on a plain surface, whatever is around the select. */
const PANEL_SURFACE = { variant: "default" as SurfaceVariants["variant"] };

/** Gives the select or a part its class, ours and the app's together: `selectClass(local, select, "trigger")`. */
export function selectClass<V>(local: { class?: unknown }, select: SmallSelect, part: SharedPart): string | ((values: V) => string) {
  /** The class for the look the select has now. */
  const classOf = () => composeTwRenderProps(local.class as never, select.slots?.()[part]()) as string | ((values: V) => string);
  return liveClass<V>(select.isLive || hasLiveProp(local, ["class"]), classOf);
}

/** Makes the button that shows what is chosen and opens the list: `selectTrigger("cell-select-trigger")`. */
export const selectTrigger =
  (dataSlot: string) =>
  (props: ButtonProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["class"]);
    const select = useContext(SmallSelectContext);

    return <Button class={selectClass<ButtonRenderProps>(local, select, "trigger") as never} data-slot={dataSlot} {...(rest as ButtonProps)} />;
  };

/** Props of the text that says what is chosen. How it moves is decided by the select. */
export interface SelectTextProps extends Omit<SelectValueProps, "motion"> {}

/** Makes the text that says what is chosen, or the placeholder: `selectText("cell-select-value")`. */
export const selectText =
  (dataSlot: string) =>
  (props: SelectTextProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const select = useContext(SmallSelectContext);
    const isStill = useContext(ListMotionContext).isAnimated === false;

    return (
      <SelectValue
        class={selectClass<SelectValueRenderProps>(local, select, "value") as never}
        data-slot={dataSlot}
        motion={isStill ? undefined : moveValue}
        {...(rest as SelectValueProps)}
      >
        {local.children as never}
      </SelectValue>
    );
  };

/** Props of the icon that says there is a list. */
export interface SelectIconProps {
  /** An icon of yours in place of ours. It gets `data-open` around it while the list is open. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Draws the icon of the library. Class and state are functions, so both are read where they are used. */
type OurIcon = (classOf: () => string | undefined, isOpen: () => boolean, rest: object) => JSX.Element;

/** Makes the icon that says there is a list: `selectIcon("cell-select-indicator", (classOf, isOpen, rest) => <span />)`. */
export const selectIcon =
  (dataSlot: string, ourIcon: OurIcon) =>
  (props: SelectIconProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const select = useContext(SmallSelectContext);
    const state = useContext(SelectStateContext) as SelectState<any> | null;
    /** Whether the list is open now. Outside of a select it never is. */
    const isOpen = (): boolean => state?.isOpen() ?? false;
    /** The class of the icon, ours and the app's together. */
    const classOf = () => composeSlotClassName(select.slots?.().indicator, local.class);
    if (!local.children) return ourIcon(classOf, isOpen, rest);

    return (
      <dom.span {...(rest as {})} aria-hidden="true" class={classOf()} data-slot={dataSlot} data-open={isOpen() || undefined}>
        {local.children}
      </dom.span>
    );
  };

/** Props of the panel with the list. */
export interface SelectPanelProps extends Omit<PopoverProps, "children" | "motion" | "drillIn"> {
  /** What stands in the panel, as a rule a `ListBox` with the options. */
  children: Content;
  /**
   * The panel comes out of the select and goes back into it. `false`: a short fade, as styles alone can do it. Read once.
   * @default `isAnimated` of the select, else true
   */
  isAnimated?: boolean;
}

/** Makes the panel with the list, below the end of the select unless `placement` says otherwise: `selectPanel("cell-select-popover")`. */
export const selectPanel =
  (dataSlot: string) =>
  (props: SelectPanelProps): JSX.Element => {
    portalTheme();
    const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "placement"]);
    const select = useContext(SmallSelectContext);
    const motion = useContext(ListMotionContext);
    const isStill = (local.isAnimated ?? motion.isAnimated) === false;
    /** The panel, made inside the provider because JSX makes its elements at once. */
    const content = () => (
      <Popover
        {...(rest as PopoverProps)}
        class={selectClass<PopoverRenderProps>(local, select, "popover") as never}
        data-slot={dataSlot}
        motion={isStill ? undefined : attachPanelMotion}
        placement={local.placement ?? "bottom end"}
      >
        {local.children}
      </Popover>
    );

    return (
      <Provider token={SurfaceContext} value={PANEL_SURFACE}>
        {content()}
      </Provider>
    );
  };
