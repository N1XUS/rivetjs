import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { BlindControlContext } from "./context.ts";
import type { BlindControlContextValue, BlindControlState } from "./context.ts";
import { createBlindKeys } from "./keys.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { BlindControlRootProps } from "./root-props.ts";
import { BlindControlScene } from "./scene.tsx";
import { SLOTS } from "./slots.ts";
import { BlindControlStatus } from "./status.tsx";
import { BlindControlStops } from "./stops.tsx";
import { createBlindValues, toShare } from "./values.ts";
import { createBlindWindow } from "./window.ts";
import { createBlindWords } from "./words.ts";

/** A window with a blind in it. It never talks to a motor: `value` is what is true, `asked` where it was sent. */
export const BlindControlRoot = (props: BlindControlRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const near = useLocale().locale;
  const sceneRef = createRef<HTMLDivElement>();
  const paneRef = createRef<HTMLDivElement>();
  const values = createBlindValues(local);
  const blindWindow = createBlindWindow(local, values, { pane: paneRef, scene: sceneRef });
  const words = createBlindWords(local, { values, isHeld: blindWindow.isHeld, near });
  const { labels } = words;

  clientEffect(
    () => {
      const next = values.value();
      const scene = sceneRef();
      if (scene) untrack(() => blindWindow.drawLevel(scene, next));
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const next = values.tilt();
      if (paneRef()) blindWindow.controller()?.tiltTo(next);
      blindWindow.keepTilt(next);
    },
    { when: "interaction" },
  );
  onCleanup(blindWindow.destroy);

  /** Whether the motor did not answer the last time. */
  const isUnanswered = (): boolean => values.face() === "unanswered";
  /** Runs what an app asks for, unless the blind cannot be used. */
  const whenEnabled = (run: () => void): void => {
    if (!untrack(() => local.isDisabled)) run();
  };
  const blind: BlindControlState = {
    value: values.value,
    wanted: values.wanted,
    tilt: values.tilt,
    text: words.status,
    asked: values.asked,
    isUnanswered,
    isHeld: blindWindow.isHeld,
    set: (next) => whenEnabled(() => values.go(toShare(next))),
    setTilt: (next) => whenEnabled(() => values.turnTo(toShare(next))),
    retry: () => whenEnabled(() => local.onRetry?.()),
  };
  const context: BlindControlContextValue = {
    blind,
    labels,
    label: () => local.label,
    place: words.place,
    percent: words.percent,
    isDisabled: () => !!local.isDisabled,
    view: () => local.view,
    canRetry: () => !!local.onRetry,
    stops: () =>
      local.stops ?? [
        { name: labels().open, value: 1 },
        { name: labels().half, value: 0.5 },
        { name: labels().closed, value: 0 },
      ],
    firstOpen: blindWindow.firstOpen,
    firstTilt: blindWindow.firstTilt,
    sceneRef,
    paneRef,
    press: (event) => blindWindow.controller()?.press(event),
    key: createBlindKeys(values),
    announcement: () => (isUnanswered() ? `${local.label}: ${labels().unanswered}` : ""),
    hasOwnLayout: () => local.children !== undefined,
  };
  return (
    <div
      role="group"
      aria-label={local.label}
      data-slot="blind-control"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-face={values.face()}
    >
      <Provider token={BlindControlContext} value={context}>
        {local.children === undefined ? (
          <>
            <BlindControlScene />
            <BlindControlStatus />
            {context.stops().length ? <BlindControlStops /> : null}
          </>
        ) : (
          <>
            {renderChildren(local.children, blind)}
            <span role="status" class={SLOTS.live()}>
              {context.announcement()}
            </span>
          </>
        )}
      </Provider>
    </div>
  );
};
