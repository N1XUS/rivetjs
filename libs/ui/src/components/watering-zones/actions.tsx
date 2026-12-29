import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Droplets, Map as MapIcon, SlidersHorizontal, Square } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useWatering } from "./context.ts";
import type { WateringZonesState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `WateringZones.Actions`, the row of buttons. */
export interface WateringZonesActionsProps extends ElementProps<"div"> {
  /** What stands in the row. @default StartButton, when there is something for it to do, and SettingsButton */
  children?: PartChildren<WateringZonesState>;
}

/** The buttons at the bottom. One that would do nothing is left out. */
export const WateringZonesActions = (props: WateringZonesActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { canGo, watering } = useWatering("WateringZones.Actions");
  return (
    <div
      data-slot="watering-zones-actions"
      {...rest}
      class={composeSlotClassName(SLOTS.actions, local.class)}
    >
      {local.children === undefined ? (
        <>
          {canGo() ? <WateringZonesStartButton /> : null}
          <WateringZonesSettingsButton />
        </>
      ) : (
        renderChildren(local.children, watering)
      )}
    </div>
  );
};

/** The start button, for a function as its children. */
export interface WateringZonesStartButtonState {
  /** "Water now", "Stop", "Go on", "Try again", "Water anyway" */
  text: () => string;
  /** Whether it has begun and is not over yet. */
  isRunning: () => boolean;
  /** Whether the controller was asked and has not answered yet. */
  isAsked: () => boolean;
  /** Whether the controller did not answer the last time. */
  isUnanswered: () => boolean;
  /** Does the same as a press on the button. */
  press: () => void;
  /** Icon and text, as without a function. */
  defaultChildren: () => Content;
}

/** Props of `WateringZones.StartButton`: what stands in it. */
export interface WateringZonesStartButtonProps extends ElementProps<"button"> {
  /** What stands in the button. @default an icon and what a press will do */
  children?: PartChildren<WateringZonesStartButtonState>;
}

/** What can be done now: start, stop, go on, try again, water anyway. */
export const WateringZonesStartButton = (props: WateringZonesStartButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { evening, go, goText, watering } = useWatering("WateringZones.StartButton");
  const { isRunning, isUnanswered } = watering;
  /** Whether start or stop has no answer yet. */
  const isAsked = (): boolean => watering.asked() !== undefined;
  /** How the button looks while the controller is asked. */
  const answerState = (): "asked" | "unanswered" | undefined => {
    if (isAsked()) return "asked";
    return isUnanswered() ? "unanswered" : undefined;
  };
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => (
    <>
      <span aria-hidden="true" class={SLOTS.icons()} data-turned={isRunning() ? "" : undefined}>
        <Icon data-icon="off" icon={Droplets} />
        <Icon data-icon="on" icon={Square} />
      </span>
      <TextSwapRoot animation="status">{goText()}</TextSwapRoot>
    </>
  );
  const state: WateringZonesStartButtonState = {
    text: goText,
    isRunning,
    isAsked,
    isUnanswered,
    press: go,
    defaultChildren: ours,
  };
  return (
    <button
      type="button"
      data-slot="watering-zones-start-button"
      {...rest}
      aria-busy={isAsked() ? "true" : undefined}
      class={composeSlotClassName(SLOTS.go, local.class)}
      data-state={answerState()}
      disabled={(!isRunning() && !evening.total()) || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) go();
      }}
    >
      {local.children === undefined ? ours() : renderChildren(local.children, state)}
    </button>
  );
};

/** The button of the settings, for a function as its children. */
export interface WateringZonesSettingsButtonState {
  /** Whether the settings are open now. */
  isOpen: () => boolean;
  /** Opens the settings of all zones, or closes what is open. */
  toggle: () => void;
  /** The icon, as without a function. */
  defaultChildren: () => Content;
}

/** Props of `WateringZones.SettingsButton`: what stands in it. */
export interface WateringZonesSettingsButtonProps extends ElementProps<"button"> {
  /** What stands in the button. @default an icon that turns into a map while the settings are open */
  children?: PartChildren<WateringZonesSettingsButtonState>;
}

/** The settings of all zones, and back. */
export const WateringZonesSettingsButton = (props: WateringZonesSettingsButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { home, watering, words } = useWatering("WateringZones.SettingsButton");
  const { isOpen } = watering;
  /** Opens the settings of all zones, or closes what is open. */
  const toggle = (): void => (untrack(isOpen) ? watering.close() : watering.open());
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => (
    <span aria-hidden="true" class={SLOTS.icons()} data-turned={isOpen() && home() ? "" : undefined}>
      <Icon data-icon="off" icon={SlidersHorizontal} />
      <Icon data-icon="on" icon={MapIcon} />
    </span>
  );
  return (
    <button
      type="button"
      aria-label={isOpen() && home() ? words("garden") : words("settings")}
      data-slot="watering-zones-settings-button"
      {...rest}
      aria-expanded={isOpen()}
      class={composeSlotClassName(SLOTS.gear, local.class)}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) toggle();
      }}
    >
      {local.children === undefined
        ? ours()
        : renderChildren(local.children, { isOpen, toggle, defaultChildren: ours })}
    </button>
  );
};
