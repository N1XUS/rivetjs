// LivePill: a small live status that turns from one shape into another. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachScenes` of `@rivetjs/cdk/scenes`; this file is markup and names.
// - Every scene is ordinary markup, laid out as it looks at rest. The server renders all of them and hides the ones that do not
//   show, so the first page is right without a script. From then on the cdk owns `data-scene`, `hidden` and `inert`.
// - What changes inside a scene on show: the pill follows its size (`attachScenes`), an icon turns into the next one (`swapIcons`),
//   words and numbers bring their own motion (`TextSwap`, `AnimatedNumber`).
// - A scene that can be pressed has a real button behind its content, so buttons inside it are not nested in a button.
import { controllable, controlledValue, setControlledValue } from "@rivetjs/cdk/interactions";
import { attachScenes } from "@rivetjs/cdk/scenes";
import type { ScenesController } from "@rivetjs/cdk/scenes";
import { createContext, onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import type { LivePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { swapIcons } from "../../utils/swap-icons.ts";

const SLOTS = livePillVariants();

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onProgress"> & { class?: string; children?: Content };

interface LivePillContextValue {
  /** The scene the server renders. */
  first?: string;
  change?: (scene: string) => void;
}
const LivePillContext = createContext<LivePillContextValue>({});

/* -------------------------------------------------------------------------------------------------
 * LivePill Root
 * -----------------------------------------------------------------------------------------------*/
interface LivePillRootProps extends DivProps {
  /** One `LivePill.Part`, or two that split and join. */
  children?: Content;
  /** Name of the scene that shows (controlled). */
  scene?: string | Signal<string> | (() => string);
  /** Name of the first scene (uncontrolled). */
  defaultScene?: string;
  /** A press or a pull asks for another scene. */
  onSceneChange?: (scene: string) => void;
  /** No vibration when a pull changes the scene. */
  isSilent?: boolean;
  /** The pill cannot be pulled. */
  isDisabled?: boolean;
  /**
   * Called while a pull moves, and until it rests: `0` at `from`, `1` at `to`. The same number is in `--scene-progress` on the part
   * then. Read once.
   */
  onProgress?: (progress: number) => void;
}

const LivePillRoot = (props: LivePillRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "defaultScene", "isDisabled", "isSilent", "onProgress", "onSceneChange", "scene"]);
  // Read when needed: `scene={call()}` is live, a Signal is written as well.
  const given = accessorIfLive(local, "scene") as string | Signal<string> | (() => string) | undefined;
  const state = controllable<string>(given, local.defaultScene ?? "", (scene: string) => local.onSceneChange?.(scene));
  const root = createRef<HTMLDivElement>();
  const first = untrack(state.value);
  let scenes: ScenesController | undefined;
  let icons: { destroy(): void } | undefined;
  const attach = (): ScenesController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      // An icon that is replaced in a scene on show.
      icons ??= swapIcons(element, "[data-scene-item]:has(> svg)", () => true);
      return (scenes ??= attachScenes(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onSceneChange(scene) {
          setControlledValue(state, scene);
          return untrack(() => controlledValue(state)) === scene;
        },
        onProgress: local.onProgress ? (progress) => local.onProgress?.(progress) : undefined,
      }));
    });
  clientEffect(
    () => {
      const scene = state.value();
      attach()?.go(scene);
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    scenes?.destroy();
    icons?.destroy();
  });
  return (
    <div
      role="group"
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="live-pill"
      data-scenes=""
      data-scene={first}
      onPointerDown={(event) => attach()?.press(event)}
    >
      <div class={SLOTS.shapes()} data-scenes-shapes="" aria-hidden="true" />
      <Provider token={LivePillContext} value={{ first, change: (scene) => setControlledValue(state, scene) }}>
        {local.children}
      </Provider>
      <span class={SLOTS.status()} data-scenes-status="" role="status" />
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LivePill Part
 * -----------------------------------------------------------------------------------------------*/
interface LivePillPartProps extends DivProps {
  /** The `LivePill.Scene`s this shape turns into. Without one for the current scene, the shape goes into its neighbour. */
  children?: Content;
  /** Two scenes a finger can pull between, up and down. Give the same change to a button or to a press on the scene. */
  pull?: { from: string; to: string };
}

const LivePillPart = (props: LivePillPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "pull"]);
  return (
    <div
      {...rest}
      class={composeSlotClassName(SLOTS.part, local.class)}
      data-slot="live-pill-part"
      data-scene-part=""
      data-scene-pull={local.pull ? `${local.pull.from} ${local.pull.to}` : undefined}
    >
      <div data-scenes-clip="">
        <div data-scenes-clip="">{local.children}</div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LivePill Scene
 * -----------------------------------------------------------------------------------------------*/
interface LivePillSceneProps extends DivProps {
  /** Name of the scene. Several names separated by spaces: the shape looks the same in all of them. */
  name: string;
  /** What this scene says, in a few words: "Call with Maya, connected". Read out when it comes in, and the name of the group. */
  label?: string;
  /** The scene is a button that goes to this scene. */
  to?: string;
  /** The scene is a button. */
  onPress?: () => void;
  /** Name of that button: "Show call controls". @default label */
  pressLabel?: string;
}

const LivePillScene = (props: LivePillSceneProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "label", "name", "onPress", "pressLabel", "to"]);
  const context = useContext(LivePillContext);
  const isShown = untrack(() => local.name.split(" ").includes(context.first ?? ""));
  return (
    <div
      role="group"
      {...rest}
      class={composeSlotClassName(SLOTS.scene, local.class)}
      data-slot="live-pill-scene"
      data-scene-name={local.name}
      data-scene-label={local.label}
      aria-label={local.label}
      hidden={!isShown}
    >
      {local.to !== undefined || local.onPress !== undefined ? (
        <button
          type="button"
          class={SLOTS.press()}
          data-slot="live-pill-press"
          data-scene-press=""
          aria-label={local.pressLabel ?? local.label}
          onClick={() => {
            local.onPress?.();
            if (local.to !== undefined) context.change?.(local.to);
          }}
        />
      ) : null}
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LivePill Item
 * -----------------------------------------------------------------------------------------------*/
interface LivePillItemProps extends DivProps {
  /** The same name in two scenes is one thing: it travels, and turns into what the other scene shows under that name. */
  name: string;
}

const LivePillItem = (props: LivePillItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "name"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.item, local.class)} data-slot="live-pill-item" data-scene-item={local.name}>
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * LivePill Action
 * -----------------------------------------------------------------------------------------------*/
interface LivePillActionProps extends Omit<JSX.IntrinsicElements["button"], "class" | "children" | "ref" | "onClick" | "disabled" | "name"> {
  /** As on `LivePill.Item`. An action that has another width or colour in the next scene grows into it. */
  name: string;
  icon?: Content;
  /** The word next to the icon. Without it, give an `aria-label`. */
  children?: Content;
  /** @default "default" */
  color?: LivePillVariants["color"];
  class?: string;
  isDisabled?: boolean;
  /** Goes to this scene. */
  to?: string;
  onPress?: () => void;
}

const LivePillAction = (props: LivePillActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "icon", "isDisabled", "name", "onPress", "to"]);
  const context = useContext(LivePillContext);
  return (
    <button
      type="button"
      {...rest}
      class={livePillVariants({ color: local.color }).action({ class: local.class })}
      data-slot="live-pill-action"
      data-scene-item={local.name}
      data-scene-box=""
      disabled={local.isDisabled}
      onClick={() => {
        local.onPress?.();
        if (local.to !== undefined) context.change?.(local.to);
      }}
    >
      <span class={SLOTS.surface()} data-scene-surface="" aria-hidden="true" />
      {local.icon !== undefined ? <span data-scene-item="icon">{local.icon}</span> : null}
      {local.children !== undefined ? <span data-scene-item="label">{local.children}</span> : null}
    </button>
  );
};

export { LivePillRoot, LivePillPart, LivePillScene, LivePillItem, LivePillAction };
export type { LivePillRootProps, LivePillPartProps, LivePillSceneProps, LivePillItemProps, LivePillActionProps };
