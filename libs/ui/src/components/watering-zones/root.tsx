import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { computed, onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { homeMapColors } from "../home-plan/home-map.tsx";
import { WateringZonesActions } from "./actions.tsx";
import { WateringZonesContext } from "./context.ts";
import type { WateringZonesContextValue } from "./context.ts";
import { firstPicture, firstPump, timeRoom } from "./first-picture.ts";
import { createGardenMap } from "./garden-map.ts";
import { DEFAULT_LIMITS } from "./limits.ts";
import { createWateringModel } from "./model.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { WateringZonesRootProps } from "./root-props.ts";
import { WateringZonesSentence } from "./sentence.tsx";
import { createFocusMove } from "./settings-view.ts";
import { SLOTS } from "./slots.ts";
import { WateringZonesStage } from "./stage.tsx";
import { createTimeAxis } from "./time-axis.ts";
import { WateringZonesTimeline } from "./timeline.tsx";
import { createWateringState } from "./watering-state.ts";
import { createZoneList } from "./zone-list.ts";

/** What the garden gets tonight: a lane for each zone on one axis of time, the pump and its rests, the garden as a map. */
export const WateringZonesRoot = (props: WateringZonesRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const near = useLocale().locale;
  const id = resumedId();
  const axisRef = createRef<HTMLDivElement>();
  const mapRef = createRef<HTMLDivElement>();
  const settingsRef = createRef<HTMLDivElement>();

  const model = createWateringModel(local, near);
  const { chosen, controls, evening, formats, most, sentences, settingsView, words } = model;
  const { isOpen, open, view } = settingsView;

  const moveFocus = createFocusMove(untrack(view));
  clientEffect(() => moveFocus(view(), settingsRef(), mapRef()), { when: "interaction" });

  const axis = createTimeAxis(local, {
    evening,
    formats,
    most,
    findElement: axisRef,
    onOpen: settingsView.flip,
    onHold: model.hold,
  });
  clientEffect(axis.follow, { when: "interaction" });

  const garden = createGardenMap(local, { evening, chosen, onPress: open });
  clientEffect(
    () => {
      const element = mapRef();
      // Everything the water depends on.
      void [evening.progress(), local.skip?.isRain, local.zones, local.settings, chosen(), view()];
      const { plan } = local;
      untrack(() => garden.show(element, plan));
    },
    { when: "visible" },
  );
  onCleanup(() => {
    axis.destroy();
    garden.destroy();
  });

  const first = firstPicture({ evening, home: untrack(() => local.plan), clock: formats.clock });
  const pump = untrack(() => firstPump(evening, local.settings));
  const zones = createZoneList(evening.findZone, () => local.zones);
  const watering = createWateringState(local, model, () => <Everything />);
  const context: WateringZonesContextValue = {
    watering,
    id,
    words,
    formats,
    evening,
    settingsView,
    pageZone: () => evening.findZone(settingsView.page()),
    home: () => local.plan,
    colors: () => local.colors,
    chosen,
    line: model.line,
    most,
    limit: (name) => local.limits?.[name] ?? DEFAULT_LIMITS[name],
    isBad: sentences.isBad,
    canGo: controls.canGo,
    go: controls.go,
    goText: sentences.goText,
    timeRoom: computed(() => timeRoom(evening.picture().span, formats.clock)),
    ids: zones.ids,
    followZone: zones.follow,
    first,
    firstPump: () => pump ?? untrack(() => firstPump(evening, local.settings)),
    joinAxis: axis.join,
    lanes: axis.lanes,
    axisRef,
    mapRef,
    settingsRef,
  };

  /** What has to be heard. It stands after the sentence, or after all parts of an own layout. */
  const live = (): Content => (
    <span class={SLOTS.live()} role="status">
      {sentences.news()}
    </span>
  );

  return (
    <div
      role="group"
      data-slot="watering-zones"
      {...rest}
      ref={(element) => bindRef(element, local.ref as never)}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-locked={evening.isLocked() ? "true" : undefined}
      data-skipped={local.skip ? "true" : undefined}
      style={{ ...styleOf(local.style), ...homeMapColors(local.colors) }}
      onKeyDown={(event) => {
        if (!appFirst(local.onKeyDown, event) || event.key !== "Escape" || !untrack(isOpen)) return;
        event.stopPropagation();
        open(null);
      }}
    >
      <Provider token={WateringZonesContext} value={context}>
        {untrack(() => local.children) === undefined ? (
          <Everything>{live()}</Everything>
        ) : (
          renderChildren(local.children, watering)
        )}
      </Provider>
      {untrack(() => local.children) === undefined ? null : live()}
    </div>
  );
};

/** All parts in our order, for a root without children. */
const Everything = (props: {
  /** What is only heard, right after the sentence. */
  children?: Content;
}): JSX.Element => (
  <>
    <WateringZonesStage />
    <WateringZonesSentence />
    {props.children}
    <WateringZonesTimeline />
    <WateringZonesActions />
  </>
);
