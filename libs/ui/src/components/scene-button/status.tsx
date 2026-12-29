import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import type { Scene, SceneSet } from "@rivetjs/cdk/device";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { SLOTS } from "./slots.ts";
import { inside } from "../../utils/inside.ts";

/** The words of the line below the scenes, to write them in another language. */
export interface SceneButtonLabels {
  /**
   * What the line says while devices are asked, from the scene, how many answered and how many there are.
   * @default "Movie night: 2 of 4"
   */
  running: (name: string, done: number, total: number) => string;
  /** What the line says when the home looks like the scene. @default "Movie night is on" */
  on: (name: string) => string;
  /**
   * When devices did not answer, from their names.
   * @default "Reading lamp didn’t answer", "2 devices didn’t answer"
   */
  unanswered: (names: readonly string[]) => string;
  /** What the line says when somebody changed a device after the scene. @default "Changed by hand" */
  changed: string;
  /** What the button says that asks the missing devices again. @default "Try again" */
  retry: string;
}

const LABELS: SceneButtonLabels = {
  running: (name, done, total) => `${name}: ${done} of ${total}`,
  on: (name) => `${name} is on`,
  unanswered: (names) =>
    names.length === 1 ? `${names[0]} didn’t answer` : `${names.length} devices didn’t answer`,
  changed: "Changed by hand",
  retry: "Try again",
};

/** What the line below the scenes knows. A function as children gets it. */
export interface SceneButtonStatusState {
  /**
   * What the line says, such as "Movie night: 2 of 4". Before the first scene it is the text of the app, or
   * empty.
   */
  text: () => string;
  /** The scene that was started last, `undefined` before the first one. */
  scene: () => Scene | undefined;
  /** Names of the devices that did not answer, to list them. */
  unanswered: () => readonly string[];
  /** Asks the devices again that did not answer. */
  retry: () => void;
  /** The words as the line draws them without a function. */
  defaultChildren: () => Content;
}

/** Connects the line with the button that asks again. */
const SceneStatusContext = createContext<{
  /** What the line knows, also for a function of the app. */
  status: SceneButtonStatusState;
  /** What the button for asking again says. */
  retry: () => string;
} | null>(null);

/** Props of the line below the scenes. */
export interface SceneButtonStatusProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** What `createScenes` returned. The line speaks about the scene that was started last. */
  scenes: Pick<SceneSet<string>, "latest">;
  /**
   * What the line says while no scene has been started, such as "All devices are online". A function draws
   * the line itself, the spoken line stays.
   */
  children?: string | ((status: SceneButtonStatusState) => Content);
  /** Words of yours, for another language. The ones you leave out stay English. */
  labels?: Partial<SceneButtonLabels>;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/**
 * The line below the scenes: how far it is, that it is on, or who did not answer. Screen readers hear it too.
 */
export const SceneButtonStatus = (props: SceneButtonStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "labels", "scenes"]);
  /** Our words, with those of the app in their place. */
  const labels = (): SceneButtonLabels => ({ ...LABELS, ...local.labels });
  /** The scene that was started last. */
  const scene = (): Scene | undefined => local.scenes.latest();
  /** Names of the devices that did not answer. */
  const lost = (): readonly string[] => scene()?.unanswered() ?? [];
  /** What the line says while there is nothing to tell. Empty when the app draws the line. */
  const idle = (): string =>
    typeof local.children === "function" && !isSlot(local.children)
      ? ""
      : ((local.children as string | undefined) ?? "");
  /** How it stands, without the counting: this is what screen readers hear. */
  const outcome = (): string => {
    const now = scene();
    if (!now) return idle();
    if (now.isRunning()) return now.name;
    if (lost().length) return labels().unanswered(lost());
    if (now.isOn()) return labels().on(now.name);
    return now.isChanged() ? labels().changed : idle();
  };
  /** What is seen in the line, with the counting. */
  const words = (): string => {
    const now = scene();
    return now?.isRunning() ? labels().running(now.name, now.done(), now.steps().length) : outcome();
  };
  const status: SceneButtonStatusState = {
    text: words,
    scene,
    unanswered: lost,
    retry: () => void untrack(scene)?.retry(),
    defaultChildren: () => (
      <TextSwapRoot animation="status" aria-hidden="true">
        {words()}
      </TextSwapRoot>
    ),
  };
  /** Whether the app draws the line itself. */
  const isLayout = (): boolean => typeof local.children === "function" && !isSlot(local.children);
  return (
    <div
      data-slot="scene-button-status"
      {...rest}
      class={composeSlotClassName(SLOTS.status, local.class)}
      data-unanswered={lost().length ? "true" : undefined}
    >
      <Provider token={SceneStatusContext} value={{ status, retry: () => labels().retry }}>
        {isLayout() ? renderChildren(local.children, status) : status.defaultChildren()}
        {/* A reader hears the beginning, the end and a failure, not every device. */}
        <span role="status" class={SLOTS.live()}>
          {outcome()}
        </span>
        {isLayout() ? null : <SceneButtonRetryButton />}
      </Provider>
    </div>
  );
};

/** Props of the button that asks the missing devices again. */
export interface SceneButtonRetryButtonProps extends Omit<ButtonProps, "class" | "children" | "onPress"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** A text or an icon of yours on the button. @default `labels.retry` */
  children?: Content;
}

/** Asks the devices again that did not answer. In a `Status`, and there only while one is missing. */
export const SceneButtonRetryButton = (props: SceneButtonRetryButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = inside(useContext(SceneStatusContext), "SceneButton.RetryButton", "SceneButton.Status");
  const { retry, status } = context;
  return (
    <>
      {status.unanswered().length ? (
        <Button
          data-slot="scene-button-retry"
          {...rest}
          class={composeSlotClassName(SLOTS.retry, local.class)}
          onPress={() => status.retry()}
        >
          {local.children ?? retry()}
        </Button>
      ) : null}
    </>
  );
};
