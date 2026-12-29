import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play } from "lucide";

import { priceTickerVariants } from "../../../styles/src/components/price-ticker/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useTicker } from "./context.ts";

const SLOTS = priceTickerVariants();

/** Props of the row above the list. */
export interface PriceTickerHeadProps extends PartProps<"div"> {
  /** What stands above the list. @default Label and PauseButton */
  children?: Content;
}

/** The row above the list, with its name and the pause button. */
export const PriceTickerHead = (props: PriceTickerHeadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      data-slot="price-ticker-head"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.head, local.class)}
    >
      {local.children ?? (
        <>
          <PriceTickerLabel />
          <PriceTickerPauseButton />
        </>
      )}
    </div>
  );
};

/** Props of the words above the list. */
export interface PriceTickerLabelProps extends PartProps<"span"> {
  /** What the list is called. @default `label` of the root */
  children?: Content;
}

/** Says what the list shows, as the app calls it. */
export const PriceTickerLabel = (props: PriceTickerLabelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label } = useTicker("PriceTicker.Label");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.label, local.class)}>
      {local.children ?? label()}
    </span>
  );
};

/** What the function child of `PauseButton` gets. */
export interface PriceTickerPauseState {
  /** Whether the prices are stopped now. */
  isPaused: () => boolean;
}

/** Props of the button that stops the prices. */
export interface PriceTickerPauseButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default two icons, one for each state */
  children?: PartChildren<PriceTickerPauseState>;
}

/** Stops the prices, and lets them go on with the newest ones. */
export const PriceTickerPauseButton = (props: PriceTickerPauseButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const { isPaused, setPaused, words } = useTicker("PriceTicker.PauseButton");
  return (
    <button
      type="button"
      aria-label={words.label("pause")}
      data-slot="price-ticker-pause"
      {...rest}
      ref={local.ref}
      aria-pressed={isPaused() ? "true" : "false"}
      class={composeSlotClassName(SLOTS.pause, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) setPaused(!untrack(isPaused));
      }}
    >
      {local.children === undefined ? (
        <>
          <Icon data-when="running" icon={Pause} />
          <Icon data-when="paused" icon={Play} />
        </>
      ) : (
        renderChildren(local.children, { isPaused })
      )}
    </button>
  );
};
