import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CellSwitchVariants } from "../../../styles/src/components/cell-switch/index.ts";
import { cellSwitchVariants } from "../../../styles/src/components/cell-switch/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SwitchContent, SwitchControl, SwitchRoot, SwitchThumb } from "../switch/switch.tsx";
import type { SwitchContentProps, SwitchControlSpanProps, SwitchRootProps } from "../switch/switch.tsx";

/** What the cell shares with the parts inside. */
interface CellSwitchContext {
  /** Set inside of a `CellSwitch`: parts outside of one take only the classes of the app. */
  inCell?: true;
  /** A grey cell for the page, or one in the color of a card (`secondary`) for a grey container. */
  variant?: CellSwitchVariants["variant"];
}

/** Connects the cell with the parts inside. */
const CellSwitchContext = createContext<CellSwitchContext>({});

/** The functions that give the class of each part. */
type CellSwitchSlots = ReturnType<typeof cellSwitchVariants>;
const SLOTS: Record<string, CellSwitchSlots> = {};
/** The classes of all parts for one variant, made once. */
const slotsFor = (variant: CellSwitchVariants["variant"]): CellSwitchSlots =>
  (SLOTS[String(variant)] ??= cellSwitchVariants({ variant }));
/** The classes for a part, `undefined` outside of a `CellSwitch`. */
const slotsOf = (context: CellSwitchContext): CellSwitchSlots | undefined =>
  context.inCell ? slotsFor(context.variant) : undefined;

/** Props of the cell with a switch at its end. */
interface CellSwitchRootProps
  extends Omit<SwitchRootProps, "label" | "description" | "size">, CellSwitchVariants {
  /**
   * What the switch turns on, at the start of the cell. For a cell without children, which then draws its
   * parts itself.
   */
  label?: Content;
  /** A muted line under the `label`, also only for a cell without children. */
  description?: Content;
}

/**
 * The cell of a settings list. It holds the state of the switch and draws its parts when you give it only a
 * `label`.
 */
const CellSwitchRoot = (props: CellSwitchRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "description", "label", "variant"]);
  const contextValue: CellSwitchContext = {
    inCell: true,
    /** Read again on every use, as the prop is live. */
    get variant() {
      return local.variant;
    },
  };
  const children = local.children;
  const label = local.label;
  const description = local.description;
  /** A function, as JSX makes its elements at once and they have to be made inside the provider. */
  const content = () => (
    <SwitchRoot
      {...(rest as SwitchRootProps)}
      class={slotsFor(local.variant).base({ class: local.class as string | undefined })}
    >
      {children === undefined ? (
        <CellSwitchTrigger>
          <CellSwitchLabel>
            {label}
            {description !== undefined && (
              <span class={slotsFor(local.variant).description()} data-slot="cell-switch-description">
                {description}
              </span>
            )}
          </CellSwitchLabel>
          <CellSwitchControl />
        </CellSwitchTrigger>
      ) : (
        children
      )}
    </SwitchRoot>
  );
  return (
    <Provider token={CellSwitchContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the row that turns the switch on and off. */
interface CellSwitchTriggerProps extends SwitchContentProps {}

/** The whole row. A press anywhere on it turns the switch on or off. */
const CellSwitchTrigger = (props: CellSwitchTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSwitchContext);
  return (
    <SwitchContent
      {...rest}
      class={composeSlotClassName(slotsOf(context)?.trigger, local.class as string | undefined)}
    >
      {local.children}
    </SwitchContent>
  );
};

/** Props of the text at the start of the cell. */
type CellSwitchLabelProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The text at the start of the cell, which also names the switch for screen readers. */
const CellSwitchLabel = (props: CellSwitchLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSwitchContext);
  return (
    <span
      class={composeSlotClassName(slotsOf(context)?.label, local.class)}
      data-slot="cell-switch-label"
      {...rest}
    >
      {local.children}
    </span>
  );
};

/** Props of the switch at the end of the cell. */
type CellSwitchControlProps = SwitchControlSpanProps;

/** The switch at the end of the cell. Give it children to draw your own thumb. */
const CellSwitchControl = (props: CellSwitchControlProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(CellSwitchContext);
  /** The thumb of the app, or ours when there is none. */
  const children = (): Content => (local.children === undefined ? <SwitchThumb /> : local.children);
  return (
    <SwitchControl {...rest} class={composeSlotClassName(slotsOf(context)?.control, local.class)}>
      {children()}
    </SwitchControl>
  );
};

export { CellSwitchRoot, CellSwitchTrigger, CellSwitchLabel, CellSwitchControl, CellSwitchContext };
export type { CellSwitchRootProps, CellSwitchTriggerProps, CellSwitchLabelProps, CellSwitchControlProps };
