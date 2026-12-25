// WaveTransition: two views in one box, swapped by a wave that starts where you press. Spec:
// docs/design/specs/2026-12-23-voice-components-design.md. Motion, filter and light = `@rivetjs/cdk/effects` (`wave.ts`);
// this file is markup, state and the press.
// - The server renders both views and marks the hidden one `inert`. After that the motion owns `inert`, so `From` / `To` read
//   the state once: a changed state must first pull the old view, then bring the new one.
// - The press: down = pull, up on the button = go, leaving the button = back (coming back pulls again). A key or a screen
//   reader has no "down", so it gets the short version. `onChange` runs when the views change, not on press.
// - An `isActive` that changes from outside runs the wave too. A refused `onChange` (a controlled state that stays as it is)
//   springs back; when the state follows later, the wave starts from the button that asked.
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
import { controllable, setControlledValue, type ControlledState } from "@rivetjs/cdk/interactions/controllable";
import { createContext, onCleanup, untrack, useContext, type Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { waveTransitionVariants } from "../../../styles/src/components/wave-transition/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";

const SLOTS = waveTransitionVariants();

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/
interface WaveTransitionContext {
  id?: string;
  state?: ControlledState<boolean>;
  look?: () => WaveLook;
  readonly isDisabled?: boolean;
}

const WaveTransitionContext = createContext<WaveTransitionContext>({});

const hostOf = (element: Element): HTMLElement | null => element.closest<HTMLElement>("[data-slot=wave-transition]");
/** Keys and assistive tech have no pointer to hold. */
const canHold = (event: PressEvent): boolean => event.pointerType !== "keyboard" && event.pointerType !== "virtual";

function pull(context: WaveTransitionContext, host: HTMLElement | null, source: WaveSource, held: boolean): void {
  const { state, look } = context;
  if (!host || !state) return;
  startWave(host, {
    ...source,
    ...look?.(),
    held,
    onSwap: () => {
      const next = !untrack(state.value);
      setControlledValue(state, next);
      return untrack(state.value) === next;
    },
  });
}

/** The press is complete: let go of what is held, or run the short version. */
function go(context: WaveTransitionContext, host: HTMLElement | null, source: WaveSource): void {
  if (host && !releaseWave(host)) pull(context, host, source, false);
}

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/
interface WaveTransitionRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onChange"> {
  /** `true` shows `To`, `false` shows `From` (controlled): a value, a two-way Signal or an accessor. */
  isActive?: boolean | Signal<boolean> | (() => boolean);
  /** Which view shows first (uncontrolled). @default false */
  defaultActive?: boolean;
  /** Runs at the moment the views change: about 0.2 s after a press is released. */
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
  /** Length of the wave as a factor: `2` takes twice as long. The pull keeps its own pace. @default 1 */
  duration?: number;
  /** Turns the button off. A changed `isActive` still runs the wave. @default false */
  isDisabled?: boolean;
  class?: string;
  children?: Content;
}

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
  // Not a `ref()`: the Provider below empties that before this component's cleanup runs.
  let host: HTMLElement | undefined;
  const look = (): WaveLook => untrack(() => ({ look: local.look, palette: local.palette, duration: local.duration }));
  const context: WaveTransitionContext = {
    id,
    state,
    look,
    get isDisabled() {
      return local.isDisabled;
    },
  };

  // Follows a state that changes outside the press. The markup reads the state too, so a write wakes a resumed page.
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
        preload="visible"
      >
        {local.children}
        <div aria-hidden="true" class={SLOTS.light()} data-slot="wave-transition-light" data-wave-light="" />
        {local.trigger === "content" ? <WaveTransitionCover label={local.triggerLabel} /> : null}
      </div>
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * Content, From, To
 * -----------------------------------------------------------------------------------------------*/
interface WaveTransitionContentProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  class?: string;
  /** `WaveTransition.From` and `WaveTransition.To`. */
  children?: Content;
}

/** Holds both views: everything in here bends with the wave. */
const WaveTransitionContent = (props: WaveTransitionContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.content, local.class)} data-slot="wave-transition-content" data-wave-content="">
      {local.children}
    </div>
  );
};

interface WaveTransitionViewProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "id"> {
  class?: string;
  children?: Content;
}

/** The view while `isActive` is `false`. */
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

/** The view while `isActive` is `true`. */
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

/* -------------------------------------------------------------------------------------------------
 * Trigger
 * -----------------------------------------------------------------------------------------------*/
type WaveTransitionTriggerProps = ButtonRootProps;

/** A Button on the bottom edge. The wave starts from its middle; the button itself stays still. */
const WaveTransitionTrigger = (props: WaveTransitionTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isDisabled", "onPress", "onPressEnd", "onPressStart"]);
  const context = useContext(WaveTransitionContext);
  const middleOf = (host: HTMLElement | null, button: Element): WaveSource => (host ? waveSourceOf(host, button) : { x: 0, y: 0 });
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
        // A press that ends on the button continues in `onPress`, which wins over this.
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

/** The button of `trigger="content"`: covers the box, starts the wave at the pressed point. */
const WaveTransitionCover = (props: { label: string | undefined }): JSX.Element => {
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

/* -------------------------------------------------------------------------------------------------
 * Exports
 * -----------------------------------------------------------------------------------------------*/
export { WaveTransitionRoot, WaveTransitionContent, WaveTransitionFrom, WaveTransitionTo, WaveTransitionTrigger };
export type { WaveTransitionRootProps, WaveTransitionContentProps, WaveTransitionViewProps, WaveTransitionTriggerProps };
