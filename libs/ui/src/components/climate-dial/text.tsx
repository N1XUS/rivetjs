import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Flame, Snowflake } from "lucide";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { StatusLine } from "../../utils/status-line.tsx";
import { useClimate } from "./context.ts";
import type { ClimateDialIconState, ClimateDialState } from "./context.ts";
import { ClimateDialSpoken } from "./spoken.tsx";

const SLOTS = climateDialVariants();

/** Props of `ClimateDial.Text`, the words between the buttons. */
export interface ClimateDialTextProps extends ElementProps<"div"> {
  /** The lines between the buttons. @default Status and Hint */
  children?: PartChildren<ClimateDialState>;
}

/** The two lines between the buttons. */
export const ClimateDialText = (props: ClimateDialTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { climate, hasOwnLayout } = useClimate("ClimateDial.Text");
  return (
    <div data-slot="climate-dial-text" {...rest} class={composeSlotClassName(SLOTS.text, local.class)}>
      {local.children === undefined ? (
        <>
          <ClimateDialStatus />
          <ClimateDialHint />
        </>
      ) : (
        renderChildren(local.children, climate)
      )}
      {hasOwnLayout() ? null : <ClimateDialSpoken />}
    </div>
  );
};

/** Props of `ClimateDial.Status`, the first line. */
export interface ClimateDialStatusProps extends ElementProps<"div"> {
  /** What stands in the line. @default StatusIcon and the words */
  children?: PartChildren<ClimateDialState>;
}

/** What it does: "Warming up", and at rest how long this holds. */
export const ClimateDialStatus = (props: ClimateDialStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { climate } = useClimate("ClimateDial.Status");
  return (
    <div data-slot="climate-dial-status" {...rest} class={composeSlotClassName(SLOTS.status, local.class)}>
      {local.children === undefined ? (
        <>
          <ClimateDialStatusIcon />
          <StatusLine words={climate.status()} />
        </>
      ) : (
        renderChildren(local.children, climate)
      )}
    </div>
  );
};

/** Props of `ClimateDial.StatusIcon`, the sign in the first line. */
export interface ClimateDialStatusIconProps extends ElementProps<"span"> {
  /** Another sign in its place. @default a flame, a snowflake or a tick */
  children?: PartChildren<ClimateDialIconState>;
}

/** The sign before the words. It is away at rest and when there is no answer. */
export const ClimateDialStatusIcon = (props: ClimateDialStatusIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { climate, isTold } = useClimate("ClimateDial.StatusIcon");
  const state: ClimateDialIconState = {
    mode: climate.mode,
    defaultChildren: () => (
      <>
        <Icon icon={Flame} data-mode="heat" />
        <Icon icon={Snowflake} data-mode="cool" />
        <Icon icon={Check} data-mode="hold" />
      </>
    ),
  };
  return (
    <span
      aria-hidden="true"
      {...rest}
      class={composeSlotClassName(SLOTS.icons, local.class)}
      data-told={isTold() || climate.isUnanswered() ? "true" : undefined}
    >
      {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
    </span>
  );
};

/** Props of `ClimateDial.Hint`, the second line. */
export interface ClimateDialHintProps extends ElementProps<"div"> {
  /** What stands in the line. @default the words, and RetryButton in their place when nothing came back */
  children?: PartChildren<ClimateDialState>;
}

/** How long it takes, what comes next, or "Try again". */
export const ClimateDialHint = (props: ClimateDialHintProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { climate } = useClimate("ClimateDial.Hint");
  return (
    <div data-slot="climate-dial-hint" {...rest} class={composeSlotClassName(SLOTS.below, local.class)}>
      {local.children === undefined ? <DefaultHint /> : renderChildren(local.children, climate)}
    </div>
  );
};

/** The words of the second line, or the button in their place when nothing came back. */
const DefaultHint = (): JSX.Element => {
  const { climate, props: root } = useClimate("ClimateDial.Hint");
  return (
    <>
      {climate.isUnanswered() && root.onRetry ? (
        <ClimateDialRetryButton />
      ) : (
        <StatusLine words={climate.hint()} />
      )}
    </>
  );
};

/** Props of `ClimateDial.RetryButton`, there only without an answer. */
export interface ClimateDialRetryButtonProps extends ElementProps<"button"> {
  /** What stands on the button. @default "Try again" */
  children?: Content;
}

/** Asks again. There only while the thermostat did not answer. */
export const ClimateDialRetryButton = (props: ClimateDialRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { climate, labels, props: root } = useClimate("ClimateDial.RetryButton");
  return (
    <>
      {climate.isUnanswered() ? (
        <button
          type="button"
          data-slot="climate-dial-retry"
          {...rest}
          class={composeSlotClassName(SLOTS.retry, local.class)}
          disabled={!!root.isDisabled || !!local.disabled}
          onClick={(event) => {
            if (appFirst(local.onClick, event)) climate.retry();
          }}
        >
          {local.children ?? labels().retry}
        </button>
      ) : null}
    </>
  );
};
