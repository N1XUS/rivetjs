import { useLocale } from "@rivetjs/cdk/i18n";
import { bigStep } from "@rivetjs/cdk/keys";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { radialDialVariants } from "../../../styles/src/components/radial-dial/index.ts";
import { styleOf } from "../../utils/given-style.ts";
import { readGiven, storeGiven } from "../../utils/given.ts";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { createDialBehavior } from "./behavior.ts";
import { RadialDialContext } from "./context.ts";
import type { RadialDialContextValue, RadialDialState } from "./context.ts";
import { createDialScale } from "./dial-scale.ts";
import { RadialDialRing } from "./ring.tsx";
import { OWN_PROPS } from "./root-props.ts";
import type { RadialDialRootProps } from "./root-props.ts";
import { RadialDialBelow, RadialDialValue } from "./value.tsx";

const SLOTS = radialDialVariants();

/** A round dial that turns like a knob, with its number in the middle. */
export const RadialDialRoot = (props: RadialDialRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const locale = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const own = signal(untrack(() => local.defaultValue ?? local.min ?? 0));
  /** The value of now: the app's, or our own. */
  const value = (): number => readGiven(local.value) ?? own();
  const scale = createDialScale(local, value, locale);
  const isHeld = signal(false);

  /** Stores a step where the value lives and tells the app. */
  const change = (next: number): void => {
    storeGiven(
      untrack(() => local.value),
      own,
      next,
    );
    local.onChange?.(next);
  };
  const behavior = createDialBehavior({
    root,
    props: local,
    scale,
    value,
    onChange: change,
    onHold: (isTaken) => isHeld.set(isTaken),
  });

  clientEffect(
    () => {
      const next = value();
      behavior.attach()?.show(next);
    },
    { when: "interaction" },
  );
  let shape = untrack(scale.shape);
  clientEffect(
    () => {
      const next = scale.shape();
      if (shape !== next) behavior.attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  let wasDone = untrack(() => local.isDone);
  clientEffect(
    () => {
      const isDone = local.isDone;
      if (isDone && !wasDone) behavior.attach()?.wave();
      wasDone = isDone;
    },
    { when: "interaction" },
  );
  onCleanup(behavior.destroy);

  const dial: RadialDialState = {
    value,
    text: () => scale.text(value()),
    unit: () => local.unit,
    isHeld,
    set(next) {
      if (untrack(() => local.isDisabled)) return;
      const to = untrack(() => scale.nearest(next));
      if (to === untrack(value)) return;
      change(to);
      local.onChangeEnd?.(to);
    },
  };
  const context: RadialDialContextValue = { dial, scale };
  /** The color of the app, for the value of now if it is a function. */
  const color = (): string | undefined =>
    typeof local.color === "function" ? local.color(scale.nearest(value())) : local.color;
  /** Our number, or what the app puts in the middle. Called inside the Provider. */
  const content = (): Content =>
    local.children === undefined ? (
      <>
        <RadialDialValue />
        <RadialDialMiddle />
        <RadialDialBelow />
      </>
    ) : (
      <>
        <RadialDialMiddle />
        {renderChildren(local.children, dial)}
      </>
    );
  return (
    <div
      data-slot="radial-dial"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={radialDialVariants({ size: local.size }).base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-radial-dial=""
      style={{
        ...(color() === undefined ? {} : { "--radial-dial-color": color() }),
        ...styleOf(local.style),
      }}
    >
      <div
        class={SLOTS.wheel()}
        data-dial-wheel=""
        data-slot="radial-dial-wheel"
        onPointerDown={(event) => behavior.attach()?.press(event)}
      >
        <Provider token={RadialDialContext} value={context}>
          <RadialDialRing />
          {content()}
        </Provider>
        <input
          type="range"
          // Clockwise is more on every page, so the slider never turns around.
          dir="ltr"
          aria-label={local["aria-label"]}
          aria-labelledby={local["aria-labelledby"]}
          aria-valuetext={untrack(() => scale.spoken(scale.nearest(value())))}
          class={SLOTS.input()}
          data-dial-input=""
          data-slot="radial-dial-input"
          disabled={local.isDisabled}
          min={scale.range().min}
          max={scale.range().max}
          step={scale.range().step}
          name={local.name}
          value={untrack(() => scale.nearest(value()))}
          onInput={(event) => behavior.attach()?.input(event)}
          onKeyDown={(event) => bigStep(event)}
        />
      </div>
    </div>
  );
};

/** Here a finger scrolls the page. Below everything an app puts in the middle, so its buttons can be pressed. */
const RadialDialMiddle = (): JSX.Element => (
  <div aria-hidden="true" class={SLOTS.middle()} data-dial-middle="" data-slot="radial-dial-middle" />
);
