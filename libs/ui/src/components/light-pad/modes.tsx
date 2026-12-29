import type { LightKind } from "@rivetjs/cdk/light-tone";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { PartChildren } from "../../utils/part-props.ts";
import { SegmentItem, SegmentRoot } from "../segment/segment.tsx";
import type { SegmentItemProps, SegmentRootProps } from "../segment/segment.tsx";
import { usePadContext } from "./context.ts";

const SLOTS = lightPadVariants();
export const KINDS = ["white", "color", "gradient"] as const;

/** Props of the Segment that belong to the pad, so an app cannot set them. */
type OwnedByPad = "children" | "class" | "defaultSelectedKey" | "onSelectionChange" | "selectedKey";

/** Props of the switch between kinds of light: those of a [Segment](/components/segment/), except what is chosen. */
export interface LightPadModesProps extends Omit<SegmentRootProps, OwnedByPad> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The kinds, in your order. @default a Mode for each of the three */
  children?: Content;
}

/** Switches between white, color and gradient. */
export const LightPadModes = (props: LightPadModesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled"]);
  const { chooseKind, labels, state } = usePadContext("LightPad.Modes");
  return (
    <SegmentRoot
      aria-label={labels().modes}
      {...rest}
      class={composeSlotClassName(SLOTS.modes, local.class)}
      isDisabled={state.isDisabled() || !!local.isDisabled}
      selectedKey={state.kind()}
      onSelectionChange={(key) => chooseKind(key as LightKind)}
    >
      {local.children === undefined ? KINDS.map((kind) => <LightPadMode kind={kind} />) : local.children}
    </SegmentRoot>
  );
};

/** What a function child of `Mode` can read and do. */
export interface LightPadModeState {
  /** The kind of light this part stands for. */
  kind: () => LightKind;
  /** Whether the light is of this kind right now. */
  isSelected: () => boolean;
  /** Whether the lamp cannot do it, or the pad is switched off. */
  isDisabled: () => boolean;
  /** Goes to this kind of light, near the one that is on. */
  choose: () => void;
  /** The name of the kind, as we draw it. */
  defaultChildren: () => Content;
}

/** Props of one kind in the switch. */
export interface LightPadModeProps extends Omit<SegmentItemProps, "children" | "class" | "id"> {
  /** The kind of light that a press goes to. */
  kind: LightKind;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** An icon or a word of yours for the kind. @default its name */
  children?: PartChildren<LightPadModeState>;
}

/** One kind of light. Switched off when the lamp cannot do it: leave the part out to hide it. */
export const LightPadMode = (props: LightPadModeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "kind"]);
  const { chooseKind, labels, state } = usePadContext("LightPad.Mode");
  /** Tells whether this kind alone is switched off. */
  const isOff = (): boolean => !!local.isDisabled || !state.modes().includes(local.kind);
  const mode: LightPadModeState = {
    kind: () => local.kind,
    isSelected: () => state.kind() === local.kind,
    isDisabled: () => isOff() || state.isDisabled(),
    choose() {
      if (!untrack(mode.isDisabled)) chooseKind(local.kind);
    },
    defaultChildren: () => labels()[local.kind],
  };
  return (
    <SegmentItem
      {...rest}
      id={local.kind}
      class={composeSlotClassName(SLOTS.mode, local.class)}
      isDisabled={isOff()}
    >
      {local.children === undefined ? mode.defaultChildren() : renderChildren(local.children, mode)}
    </SegmentItem>
  );
};
