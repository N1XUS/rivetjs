import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { PressEvent } from "@rivetjs/cdk/button";
import {
  cancelWave,
  releaseWave,
  startWave,
  stopWave,
  syncWave,
  waveSourceOf,
  type EffectLook,
  type EffectPalette,
  type WaveLook,
  type WaveOrigin,
  type WaveSource,
} from "@rivetjs/cdk/effects";
import { resumedId } from "@rivetjs/cdk/id";
import {
  controllable,
  setControlledValue,
  type ControlledState,
} from "@rivetjs/cdk/interactions/controllable";
import { createContext, onCleanup, untrack, useContext, type Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { waveTransitionVariants } from "../../../styles/src/components/wave-transition/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";

const SLOTS = waveTransitionVariants();

/** What the root shares with views and button. Empty for parts that stand outside of one. */
interface WaveTransitionContext {
  /** The id of the box, from which the two views get theirs. */
  id?: string;
  /** Which view shows: `true` for `To`, `false` for `From`. */
  state?: ControlledState<boolean>;
  /** Light, colours and pace of the wave, read when one starts. */
  look?: () => WaveLook;
  /** Whether the button is off for the whole box. */
  readonly isDisabled?: boolean;
}

const WaveTransitionContext = createContext<WaveTransitionContext>({});

/** The box around a pressed button, which is where the wave runs. */
const hostOf = (element: Element): HTMLElement | null =>
  element.closest<HTMLElement>("[data-wave-transition]");
/** Whether the press can pull and hold. Keys and screen readers have no pointer to hold. */
const canHold = (event: PressEvent): boolean =>
  event.pointerType !== "keyboard" && event.pointerType !== "virtual";

/** Bends the content towards the press. `held` waits for the release, otherwise the wave follows at once. */
function pull(
  context: WaveTransitionContext,
  host: HTMLElement | null,
  source: WaveSource,
  held: boolean,
): void {
  const { state, look } = context;
  if (!host || !state) return;
  startWave(host, {
    ...source,
    ...look?.(),
    held,
    /** Changes the view in the middle of the wave, and says whether the app went along. */
    onSwap: () => {
      const next = !untrack(state.value);
      setControlledValue(state, next);
      return untrack(state.value) === next;
    },
  });
}

/** Ends the press: lets go of what is held, or runs the short version for a key. */
function go(context: WaveTransitionContext, host: HTMLElement | null, source: WaveSource): void {
  if (host && !releaseWave(host)) pull(context, host, source, false);
}

/** Props of the box with the two views. */
interface WaveTransitionRootProps extends Omit<
  JSX.IntrinsicElements["div"],
  "class" | "children" | "onChange"
> {
  /** Which view shows: `true` for `To`, `false` for `From`. A value, an accessor or a two-way Signal. */
  isActive?: boolean | Signal<boolean> | (() => boolean);
  /** Which view shows at the start, while you do not set `isActive`. @default false */
  defaultActive?: boolean;
  /** Called at the moment the views change, about 0.2 s after a press is released. */
  onChange?: (isActive: boolean) => void;
  /**
   * What starts the wave. `"button"`: a `WaveTransition.Trigger`. `"content"`: a press anywhere on the box, at the pressed
   * point; a transparent button covers the views then, so links and buttons inside them cannot be pressed.
   *
   * @default "button"
   */
  trigger?: "button" | "content";
  /** Name of the covering button of `trigger="content"`. Without it the button is named by the text of the shown view. */
  triggerLabel?: string;
  /**
   * Start of the wave when `isActive` changes without a press: a side, or a share of the box (`{ x: 1, y: 0.4 }`).
   *
   * @default "center"
   */
  origin?: WaveOrigin;
  /**
   * How the light on the wave is drawn: fine dots, square pixels, soft light, or your own function
   * `(strength, x, y, time) => opacity`.
   *
   * @default "dither"
   */
  look?: EffectLook;
  /** Colours of the light: a named palette, or your own CSS colours in order. @default "spectrum" */
  palette?: EffectPalette;
  /** How long the wave takes: `2` is twice as long. The pull keeps its own pace. @default 1 */
  duration?: number;
  /** Turns the button off. A changed `isActive` still runs the wave. @default false */
  isDisabled?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** `WaveTransition.Content` with both views, and a `WaveTransition.Trigger`. */
  children?: Content;
}

/**
 * Two views in one box, swapped by a wave that starts where you press. For one important change of the same
 * thing.
 */
const WaveTransitionRoot = (props: WaveTransitionRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultActive",
    "duration",
    "id",
    "isActive",
    "isDisabled",
    "look",
    "onChange",
    "origin",
    "palette",
    "trigger",
    "triggerLabel",
  ]);
  const isActive = accessorIfLive(local, "isActive") as WaveTransitionRootProps["isActive"];
  const state = controllable<boolean>(isActive, local.defaultActive ?? false, local.onChange);
  const id = local.id ?? resumedId();
  // Not a `ref()`: the Provider below empties that before the cleanup of this component runs.
  let host: HTMLElement | undefined;
  /** Light, colours and pace of the wave as the props say now. */
  const look = (): WaveLook =>
    untrack(() => ({ look: local.look, palette: local.palette, duration: local.duration }));
  const context: WaveTransitionContext = {
    id,
    state,
    look,
    get isDisabled() {
      return local.isDisabled;
    },
  };

  // Follows a state that changes outside of the press. The markup reads it too, so a write wakes a resumed page.
  if (isActive !== undefined)
    clientEffect(
      () => {
        const next = state.value() === true;
        if (host) syncWave(host, next, { ...look(), origin: untrack(() => local.origin) });
      },
      { when: "interaction" },
    );
  onCleanup(() => host && stopWave(host));

  return (
    <Provider token={WaveTransitionContext} value={context}>
      <div
        {...rest}
        ref={(element: HTMLDivElement) => {
          host = element;
        }}
        id={id}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-active={state.value() ? "true" : undefined}
        data-disabled={local.isDisabled ? "true" : undefined}
        data-slot="wave-transition"
        data-wave-transition=""
        preload="visible"
      >
        {local.children}
        <div aria-hidden="true" class={SLOTS.light()} data-slot="wave-transition-light" data-wave-light="" />
        {local.trigger === "content" ? <WaveTransitionCover label={local.triggerLabel} /> : null}
      </div>
    </Provider>
  );
};

/** Props of the part that bends with the wave. */
interface WaveTransitionContentProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The two views, `WaveTransition.From` and `WaveTransition.To`. */
  children?: Content;
}

/** Holds both views, one over the other: everything in here bends with the wave. */
const WaveTransitionContent = (props: WaveTransitionContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.content, local.class)}
      data-slot="wave-transition-content"
      data-wave-content=""
    >
      {local.children}
    </div>
  );
};

/** Props of one of the two views. */
interface WaveTransitionViewProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "id"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this view. An image or a video placed directly in it becomes its background. */
  children?: Content;
}

/** The view that shows while `isActive` is `false`. The other one cannot be reached then. */
const WaveTransitionFrom = (props: WaveTransitionViewProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { id, state } = useContext(WaveTransitionContext);
  return (
    <div
      {...rest}
      id={id ? `${id}-from` : undefined}
      class={composeSlotClassName(SLOTS.view, local.class)}
      data-slot="wave-transition-from"
      data-wave-view=""
      inert={state && untrack(state.value) ? true : undefined}
      tabIndex={-1}
    >
      {local.children}
    </div>
  );
};

/** The view that shows while `isActive` is `true`. It cannot be reached before. */
const WaveTransitionTo = (props: WaveTransitionViewProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { id, state } = useContext(WaveTransitionContext);
  return (
    <div
      {...rest}
      id={id ? `${id}-to` : undefined}
      class={composeSlotClassName(SLOTS.view, local.class)}
      data-slot="wave-transition-to"
      data-wave-view=""
      inert={state && untrack(state.value) ? undefined : true}
      tabIndex={-1}
    >
      {local.children}
    </div>
  );
};

/** Props of the button that starts the wave, those of `Button`. */
type WaveTransitionTriggerProps = ButtonRootProps;

/**
 * The button on the bottom edge that swaps the views. The wave starts from its middle, the button itself
 * stays still.
 */
const WaveTransitionTrigger = (props: WaveTransitionTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isDisabled", "onPress", "onPressEnd", "onPressStart"]);
  const context = useContext(WaveTransitionContext);
  /** The middle of the button inside the box, where the wave starts. */
  const middleOf = (host: HTMLElement | null, button: Element): WaveSource =>
    host ? waveSourceOf(host, button) : { x: 0, y: 0 };
  return (
    <ButtonRoot
      {...(rest as ButtonRootProps)}
      class={composeSlotClassName(SLOTS.trigger, local.class as string | undefined)}
      data-slot="wave-transition-trigger"
      isDisabled={local.isDisabled ?? context.isDisabled}
      onPressStart={(event: PressEvent) => {
        const host = hostOf(event.target);
        if (canHold(event)) pull(context, host, middleOf(host, event.target), true);
        local.onPressStart?.(event);
      }}
      onPressEnd={(event: PressEvent) => {
        // A press that ends on the button goes on in `onPress`, which wins over this.
        const host = hostOf(event.target);
        if (host) cancelWave(host);
        local.onPressEnd?.(event);
      }}
      onPress={(event: PressEvent) => {
        const host = hostOf(event.target);
        go(context, host, middleOf(host, event.target));
        local.onPress?.(event);
      }}
    />
  );
};

/**
 * The transparent button of `trigger="content"`. It covers the box and starts the wave at the pressed point.
 */
const WaveTransitionCover = (props: {
  /** The name of the button. Without one the text of the view that shows names it. */
  label: string | undefined;
}): JSX.Element => {
  const context = useContext(WaveTransitionContext);
  const { id, state } = context;
  return (
    <ButtonPrimitive
      aria-label={props.label}
      aria-labelledby={props.label ? undefined : `${id}-${state?.value() ? "to" : "from"}`}
      aria-pressed={props.label ? state?.value() === true : undefined}
      class={SLOTS.cover()}
      data-slot="wave-transition-cover"
      isDisabled={context.isDisabled}
      onPressStart={(event: PressEvent) => {
        if (canHold(event)) pull(context, hostOf(event.target), { x: event.x, y: event.y }, true);
      }}
      onPressEnd={(event: PressEvent) => {
        const host = hostOf(event.target);
        if (host) cancelWave(host);
      }}
      onPress={(event: PressEvent) => {
        go(context, hostOf(event.target), { x: event.x, y: event.y });
      }}
    />
  );
};

export {
  WaveTransitionRoot,
  WaveTransitionContent,
  WaveTransitionFrom,
  WaveTransitionTo,
  WaveTransitionTrigger,
};
export type {
  WaveTransitionRootProps,
  WaveTransitionContentProps,
  WaveTransitionViewProps,
  WaveTransitionTriggerProps,
};
