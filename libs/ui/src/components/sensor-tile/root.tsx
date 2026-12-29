import { setText } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { swapText } from "@rivetjs/cdk/text-transition";
import { onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { createAlarmState } from "./alarm-state.ts";
import { createTileBehavior } from "./behavior.ts";
import { GroupContext, SensorTileContext } from "./context.ts";
import type { SensorTileContextValue, SensorTileState } from "./context.ts";
import { createPicture } from "./picture.ts";
import { Pieces } from "./pieces.tsx";
import { createReadings } from "./readings.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { SensorTileRootProps } from "./root-props.ts";
import { createSayings } from "./sayings.ts";
import { createTileState } from "./tile-state.ts";
import { createTimeline } from "./timeline.ts";

const SLOTS = sensorTileVariants();

/** A sensor and its last day on a small tile. The server draws all of it; until the first touch there is no script. */
export const SensorTileRoot = (props: SensorTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const group = useContext(GroupContext);
  const near = useLocale().locale;
  const isLayout = untrack(() => typeof local.children === "function" && !isSlot(local.children));
  const hasOwn = untrack(() => local.children) !== undefined;
  const root = createRef<HTMLDivElement>();
  const button = createRef<HTMLSpanElement>();

  /** The language of numbers and times. */
  const locale = (): string => local.locale ?? near;
  const timeline = createTimeline(local, group, locale);
  const readings = createReadings(local, timeline);
  const alarm = createAlarmState(local);
  const sayings = createSayings(local, { readings, timeline, alarm, locale });
  /** Where somebody reads. Only words of the app need to know, ours are written by the cdk. */
  const read = hasOwn ? signal<number | null>(null) : undefined;
  /** The place that is read as a share of the time, or `null` for now. */
  const share = (): number | null => read?.() ?? null;
  const source = { timeline, readings, alarm, sayings };
  const onRead = read && ((next: number | null) => read.set(next));
  const behavior = createTileBehavior({ ...source, root, props: local, group, onRead });

  const { frame, start } = createPicture(local, source);
  let shown = untrack(frame);
  let isStarted = false;
  clientEffect(
    () => {
      isStarted = true;
      const next = frame();
      if (!alarm.alarm()) alarm.forget();
      if (group?.isReading()) behavior.attach();
      if (next.some((value, i) => value !== shown[i])) behavior.attach()?.refresh();
      shown = next;
    },
    { when: "interaction" },
  );
  /** Words that nobody has seen yet are there at once: the button comes with them. */
  let isLabelSeen = untrack(() => !!alarm.alarm());
  clientEffect(
    () => {
      const next = sayings.action();
      const element = button();
      if (element && isLabelSeen) swapText(element, next, { animation: "status" });
      else if (element) setText(element, next);
      isLabelSeen = !!alarm.alarm();
    },
    { when: "interaction" },
  );
  onCleanup(behavior.destroy);

  // Before anything is bound: an alarm that wakes a cold tile has to find it without one.
  const first = start();

  const tile: SensorTileState = {
    ...createTileState({ ...source, share }),
    defaultChildren: () => <Pieces />,
  };
  const context: SensorTileContextValue = {
    tile,
    name: () => local.name,
    hasLine: untrack(() => !!local.history),
    curve: readings.curve,
    heights: readings.heights,
    hours: timeline.hours,
    // A part that comes later starts with what is true then.
    start: () => (isStarted ? start() : first),
    action: sayings.action,
    button,
  };
  /** Our pieces with those of the app over them, or a layout of the app. Called inside the Provider. */
  const content = (): Content =>
    isLayout ? (
      renderChildren(local.children, tile)
    ) : (
      <Pieces>{hasOwn ? (local.children as Content) : null}</Pieces>
    );

  return (
    <div
      data-slot="sensor-tile"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-alarm={alarm.phase()}
      data-flooded={first.isFlooded ? "" : undefined}
      data-level={first.level}
      data-raised={first.isRaised ? "" : undefined}
      data-sensor-tile=""
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        behavior.attach()?.press(event);
      }}
    >
      <span aria-hidden="true" class={SLOTS.back()} />
      <Provider token={SensorTileContext} value={context}>
        {content()}
      </Provider>
      <span class={SLOTS.live()} role="alert">
        {sayings.alert()}
      </span>
      <input
        type="range"
        aria-label={sayings.label("history")(local.name)}
        aria-valuetext={first.text}
        class={SLOTS.input()}
        data-sensor-input=""
        disabled={first.isRaised ? true : undefined}
        max={48}
        min={0}
        step={1}
        value={48}
        onBlur={() => behavior.current()?.blur()}
        onInput={() => behavior.attach()?.input()}
        onKeyDown={(event) => behavior.current()?.key(event)}
      />
    </div>
  );
};
