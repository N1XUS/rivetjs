import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { radialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useDial } from "./context.ts";
import type { RadialDialState, RadialDialValueState } from "./context.ts";

const SLOTS = radialDialVariants();

/** The digits, each in a place of its own. From the first touch on the controller writes them. */
const RadialDialNumber = (): JSX.Element => {
  const { scale } = useDial("RadialDial.Value");
  /** Draws the digits. Again for another scale only, never for another value. */
  const digits = (): Content => {
    scale.shape();
    return untrack(() => {
      const { empty, places, small, widest } = scale.number();
      return (
        <span
          class={SLOTS.number()}
          data-dial-number=""
          data-slot="radial-dial-number"
          style={{ "--empty": String(empty), "--places": String(widest) }}
        >
          {places.map((place) => (
            <span class={SLOTS.place()} data-dial-place="" data-narrow={place.isNarrow ? "" : undefined}>
              {place.char}
            </span>
          ))}
          {small ? (
            <span class={SLOTS.small()} data-dial-small="">
              {small}
            </span>
          ) : null}
        </span>
      );
    });
  };
  return <>{digits()}</>;
};

/** Props of `RadialDial.Value`, the number in the middle. */
export interface RadialDialValueProps extends ElementProps<"div"> {
  /** What stands in its place. @default the digits, each in a place of its own */
  children?: PartChildren<RadialDialValueState>;
}

/** The number in the middle. Not read out: the slider says it. */
export const RadialDialValue = (props: RadialDialValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { dial } = useDial("RadialDial.Value");
  const state: RadialDialValueState = { ...dial, defaultChildren: () => <RadialDialNumber /> };
  return (
    <div
      aria-hidden="true"
      data-slot="radial-dial-readout"
      {...rest}
      class={composeSlotClassName(SLOTS.readout, local.class)}
      data-dial-middle=""
      data-dial-readout=""
    >
      {local.children === undefined ? <RadialDialNumber /> : renderChildren(local.children, state)}
    </div>
  );
};

/** Props of `RadialDial.Below`, the place under the number. */
export interface RadialDialBelowProps extends ElementProps<"div"> {
  /** What stands below the number. @default Unit when there is a `unit` */
  children?: PartChildren<RadialDialState>;
}

/** Below the number: the unit, and anything of yours. */
export const RadialDialBelow = (props: RadialDialBelowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { dial } = useDial("RadialDial.Below");
  return (
    <div
      data-slot="radial-dial-below"
      {...rest}
      class={composeSlotClassName(SLOTS.below, local.class)}
      data-dial-middle=""
    >
      {local.children === undefined ? <DefaultBelow /> : renderChildren(local.children, dial)}
    </div>
  );
};

/** The unit, as long as the app gives one. */
const DefaultBelow = (): JSX.Element => {
  const { dial } = useDial("RadialDial.Below");
  return <>{dial.unit() ? <RadialDialUnit /> : null}</>;
};

/** Props of `RadialDial.Unit`, the word below the number. */
export interface RadialDialUnitProps extends ElementProps<"span"> {
  /** What stands in its place. @default the `unit` */
  children?: Content;
}

/** What the number counts. Not read out: the slider says it. */
export const RadialDialUnit = (props: RadialDialUnitProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { dial } = useDial("RadialDial.Unit");
  return (
    <span
      aria-hidden="true"
      data-slot="radial-dial-unit"
      {...rest}
      class={composeSlotClassName(SLOTS.unit, local.class)}
    >
      {local.children ?? dial.unit()}
    </span>
  );
};
