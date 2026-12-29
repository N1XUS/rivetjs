import { tick } from "@rivetjs/cdk/gestures";
import { houseRooms, isHouse } from "@rivetjs/cdk/home-plan";
import type { HomePlanStates } from "@rivetjs/cdk/home-plan";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { StyleProp } from "../../utils/part-props.ts";
import { HomePlanContext } from "./context.ts";
import type { HomePlanContextValue } from "./context.ts";
import { createDeviceWords } from "./device-words.ts";
import { createHomeEngine } from "./engine.ts";
import type { WantedPicture } from "./engine.ts";
import { createFocusMoves } from "./focus-moves.ts";
import { styleOf } from "../../utils/given-style.ts";
import { createHomeState } from "./home-state.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { HomePlanLabels } from "./labels.ts";
import { isLayerShown } from "./layer-types.ts";
import type { HomePlanLayer } from "./layer-types.ts";
import { createHomeMoves } from "./moves.ts";
import { HomePlanLive, HomePlanParts } from "./parts.tsx";
import { HomePicture } from "./picture/home-picture.tsx";
import { HousePicture } from "./picture/house-picture.tsx";
import { OWN_PROPS } from "./root-props.ts";
import type { HomePlanRootProps } from "./root-props.ts";
import { colorStyle, toneOf, viewStyle } from "./root-style.ts";
import { SLOTS } from "./slots.ts";
import { createWhere } from "./where.ts";

const NO_STATES: HomePlanStates = {};
/** The buttons at the top have this much for themselves. The same in the stylesheet, for a layout of your own. */
const BAR = 56;

/** Shows a home from above or standing up, and shares what can be done with it with the parts inside. */
export const HomePlanRoot = (props: HomePlanRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const { locale } = useLocale();
  const root = createRef<HTMLDivElement>();
  const bar = createRef<HTMLElement>();
  const id = resumedId();
  const zoom = signal(1);

  /** All words, those of the app in place of ours. */
  const labels = (): HomePlanLabels => ({ ...DEFAULT_LABELS, ...local.labels });
  /** What is known of every device, by its id. */
  const states = (): HomePlanStates => local.states ?? NO_STATES;
  /** All drawings of the app, shown or not. */
  const layers = (): readonly HomePlanLayer[] => local.layers ?? [];

  const where = createWhere(local);
  const { floor, floors, house, isWhole, plan, room, view } = where;
  const focus = createFocusMoves(root);
  const moves = createHomeMoves(where, focus);
  const words = createDeviceWords(local, { floors, plan, states, labels, locale });
  const first = untrack(() => ({ floor: floor()?.id, isWhole: isWhole(), room: room() }));
  const engine = createHomeEngine(
    {
      onFloor: moves.landOnFloor,
      onRoom: moves.goToRoom,
      onWhole: where.setWhole,
      onZoom: (scale) => zoom.set(scale),
    },
    first,
  );

  /** Whether the home can be brought closer. */
  const canZoom = (): boolean => local.isZoomable ?? !!house();
  /** Pixels at the top that the flat plan leaves free. A house knows its own. */
  const spaceForBar = (): number | undefined => {
    if (house()) return undefined;
    return bar() ? BAR : 0;
  };
  /** Whether it needs the canvas for floors, layers and zoom. */
  const isLarge = (): boolean => !!house() || local.layers !== undefined || canZoom();

  clientEffect(
    () => {
      const element = root();
      const given = local.plan;
      const wanted: WantedPicture = {
        states: states(),
        room: room(),
        is3d: view() === "3d",
        top: spaceForBar(),
        daylight: local.daylight,
        floor: floor()?.id,
        isWhole: isWhole(),
        layers: local.layers,
        isZoomable: canZoom(),
      };
      // The canvas reads these two itself. Read here as well, so that it does so when they change.
      Object.values(local.colors ?? {});
      layers().forEach(isLayerShown);
      const isLargeNow = isLarge();
      if (!element) return;
      untrack(() => {
        where.keepFloor();
        engine.show(element, given, wanted, isLargeNow);
      });
    },
    { when: "visible" },
  );
  onCleanup(engine.destroy);

  const home = createHomeState({ where, moves, words, engine, states, zoom });
  const context: HomePlanContextValue = {
    home,
    labels,
    rooms: () => houseRooms(local.plan),
    whole: () => local.plan,
    layers,
    isAlone: () => layers().some((layer) => layer.isAlone && isLayerShown(layer)),
    formatZoom: (scale) => local.formatZoom?.(scale) ?? `${toOneDigit(scale, locale)}×`,
    opened: room,
    roomText: (one) => local.roomText?.(one),
    press(device) {
      tick(8);
      local.onDevicePress?.(device.id, device);
    },
    announcement() {
      const opened = where.openedRoom()?.name;
      if (opened !== undefined || !moves.hasMoved()) return opened;
      return isWhole() ? labels().whole : floor()?.name;
    },
    bar,
    focusHome: focus.focusHome,
  };

  /** The first picture. Another plan needs another one, until the canvas has taken over. */
  const picture = (): Content => {
    const given = local.plan;
    return untrack(() => {
      if (root()?.dataset.live !== undefined) return null;
      const look = {
        class: "home-plan__picture",
        id,
        colors: local.colors,
        daylight: local.daylight ?? 1,
        room: room(),
        states: states(),
      };
      if (!isHouse(given)) return <HomePicture {...look} plan={given} />;
      return <HousePicture {...look} house={given} floor={floor()!.id} isWhole={isWhole()} />;
    });
  };
  /** The colors and the place of the view, and room for the bar when it is ours. */
  const style = (): StyleProp => {
    const hasOwnBar = local.children === undefined && !house();
    return {
      ...styleOf(local.style),
      ...colorStyle(local.colors),
      ...(hasOwnBar ? { "--bar": `${local.hasControls === false ? 0 : BAR}px` } : {}),
      ...viewStyle(where),
    };
  };
  const cardTone = untrack(() => toneOf(local.colors?.card));
  const floorTone = untrack(() => toneOf(local.colors?.floor));

  return (
    <div
      role="group"
      aria-label={labels().home}
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-floor-tone={floorTone}
      data-floors={floors().length || undefined}
      data-large={isLarge() ? "" : undefined}
      data-room={room() ?? undefined}
      data-slot="home-plan"
      data-tone={cardTone}
      data-whole={isWhole() ? "" : undefined}
      style={style()}
      onKeyDown={(event) => {
        // Closer to the home, Escape goes back to the whole picture first.
        const isEscape =
          appFirst(local.onKeyDown, event) && event.key === "Escape" && !event.defaultPrevented;
        if (!isEscape || untrack(room) === null) return;
        // The layer of the app has its keys for itself.
        if ((event.target as Element).closest("[data-home-plan-overlay]")) return;
        // A button that is switched off is no way out for a key either.
        if (untrack(root)?.querySelector("[data-home-plan-back]:disabled")) return;
        event.preventDefault();
        event.stopPropagation();
        moves.goToRoom(null);
      }}
    >
      {picture()}
      <canvas aria-hidden="true" class={SLOTS.canvas()} data-home-plan-canvas="" />
      <Provider token={HomePlanContext} value={context}>
        {local.children === undefined ? (
          <HomePlanParts
            isHouse={!!house()}
            hasLayers={!!local.layers}
            isZoomable={canZoom()}
            hasDevices={!!local.onDevicePress}
            hasControls={local.hasControls !== false}
          />
        ) : (
          <>
            {renderChildren(local.children, home)}
            <HomePlanLive />
          </>
        )}
      </Provider>
    </div>
  );
};

/** Writes a number with one digit after the point, in the language of the page. */
const toOneDigit = (value: number, locale: string): string =>
  value.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
