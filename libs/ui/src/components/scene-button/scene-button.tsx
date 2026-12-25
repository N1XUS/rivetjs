// SceneButton: one press asks several devices, one after another, and shows who has answered.
// Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - The order, the waiting and the question whether the home still looks like the scene are `createScenes` of `@rivetjs/cdk/device`.
//   This file is markup and words. Its buttons are the cdk Button: of two quick taps Safari sends the first one no `click`.
//   Without `scene` it takes `isOn` and `steps` from your own state.
import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { Scene, SceneSet, SceneStepState } from "@rivetjs/cdk/device";
import { tick } from "@rivetjs/cdk/gestures";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { sceneButtonVariants } from "../../../styles/src/components/scene-button/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";

const SLOTS = sceneButtonVariants();

/* -------------------------------------------------------------------------------------------------
 * SceneButton Root
 * -----------------------------------------------------------------------------------------------*/
interface SceneButtonRootProps extends Omit<ButtonProps, "class" | "children" | "isPending" | "name" | "onPress" | "render"> {
  /** A scene of `createScenes`. A press starts it. */
  scene?: Scene;
  /** Name on the button. @default the name of the scene */
  children?: Content;
  /** Above the name. */
  icon?: Content;
  /** Without `scene`: the home looks like it. */
  isOn?: boolean | (() => boolean);
  /** Without `scene`: a dot for every device. */
  steps?: readonly SceneStepState[] | (() => readonly SceneStepState[]);
  isDisabled?: boolean;
  /** After a press. With `scene` it has been started. */
  onPress?: () => void;
  class?: string;
}

const NONE: readonly SceneStepState[] = [];

const SceneButtonRoot = (props: SceneButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "icon", "isDisabled", "isOn", "onPress", "scene", "steps"]);
  const isOn = (): boolean => local.scene?.isOn() ?? (typeof local.isOn === "function" ? local.isOn() : !!local.isOn);
  const steps = (): readonly SceneStepState[] => local.scene?.steps() ?? (typeof local.steps === "function" ? local.steps() : (local.steps ?? NONE));
  // One element per device for good: a dot changes its state, it is not made again.
  const places = Array.from({ length: untrack(steps).length }, (_, index) => index);
  return (
    <Button
      {...rest}
      aria-pressed={isOn() ? "true" : "false"}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="scene-button"
      isDisabled={local.isDisabled}
      onPress={() => {
        tick(8);
        // A scene that is on its way is not asked twice.
        if (local.scene && !untrack(local.scene.isRunning)) void local.scene.start();
        local.onPress?.();
      }}
    >
      {local.icon ? (
        <span aria-hidden="true" class={SLOTS.icon()} data-slot="scene-button-icon">
          {local.icon}
        </span>
      ) : null}
      <span class={SLOTS.label()} data-slot="scene-button-label">
        {local.children ?? local.scene?.name}
      </span>
      <span aria-hidden="true" class={SLOTS.dots()} data-slot="scene-button-dots">
        {places.map((index) => (
          <i class={SLOTS.dot()} data-state={steps()[index]} />
        ))}
      </span>
    </Button>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SceneButton Group
 * -----------------------------------------------------------------------------------------------*/
interface SceneButtonGroupProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  "aria-label"?: string;
  class?: string;
}

const SceneButtonGroup = (props: SceneButtonGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div role="group" {...rest} class={composeSlotClassName(SLOTS.group, local.class)} data-slot="scene-button-group">
      {local.children}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * SceneButton Status
 * -----------------------------------------------------------------------------------------------*/
interface SceneButtonLabels {
  running: (name: string, done: number, total: number) => string;
  on: (name: string) => string;
  /** One name, or several. */
  unanswered: (names: readonly string[]) => string;
  changed: string;
  retry: string;
}

const LABELS: SceneButtonLabels = {
  running: (name, done, total) => `${name}: ${done} of ${total}`,
  on: (name) => `${name} is on`,
  unanswered: (names) => (names.length === 1 ? `${names[0]} didn’t answer` : `${names.length} devices didn’t answer`),
  changed: "Changed by hand",
  retry: "Try again",
};

interface SceneButtonStatusProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** What `createScenes` returned. */
  scenes: Pick<SceneSet<string>, "latest">;
  /** While no scene has been started: "All devices are online". */
  children?: string;
  /** Words in another language. */
  labels?: Partial<SceneButtonLabels>;
  class?: string;
}

const SceneButtonStatus = (props: SceneButtonStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "labels", "scenes"]);
  const labels = (): SceneButtonLabels => ({ ...LABELS, ...local.labels });
  const scene = (): Scene | undefined => local.scenes.latest();
  const lost = (): readonly string[] => scene()?.unanswered() ?? [];
  /** How it stands, without the counting. */
  const outcome = (): string => {
    const now = scene();
    if (!now) return local.children ?? "";
    if (now.isRunning()) return now.name;
    if (lost().length) return labels().unanswered(lost());
    if (now.isOn()) return labels().on(now.name);
    return now.isChanged() ? labels().changed : (local.children ?? "");
  };
  const words = (): string => {
    const now = scene();
    return now?.isRunning() ? labels().running(now.name, now.done(), now.steps().length) : outcome();
  };
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.status, local.class)} data-slot="scene-button-status" data-unanswered={lost().length ? "true" : undefined}>
      <TextSwapRoot animation="status" aria-hidden="true">
        {words()}
      </TextSwapRoot>
      {/* A reader hears the beginning, the end and a failure, not every device. */}
      <span role="status" class={SLOTS.live()}>
        {outcome()}
      </span>
      {lost().length ? (
        <Button class={SLOTS.retry()} data-slot="scene-button-retry" onPress={() => void untrack(scene)?.retry()}>
          {labels().retry}
        </Button>
      ) : null}
    </div>
  );
};

export { SceneButtonGroup, SceneButtonRoot, SceneButtonStatus };
export type { SceneButtonGroupProps, SceneButtonLabels, SceneButtonRootProps, SceneButtonStatusProps };
