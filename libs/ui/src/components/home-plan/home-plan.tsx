// HomePlan: the home from above or standing up, with the light its lamps really give. Press a room to go in, drag to turn it.
// Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - Drawing, light and gestures are `attachHomePlan` of `@rivetjs/cdk/home-plan`. This file is markup, words and who holds what.
// - Rooms and devices are real buttons over the picture. The server sends the flat home as SVG with everything in its place, so the page
//   is complete before any code runs; the canvas takes over when the plan comes into view.
import { attachHomePlan, homeDevices, homeView, levelOf } from "@rivetjs/cdk/home-plan";
import type { HomeDevice, HomePlanColors, HomePlanController, HomePlanShape, HomePlanStates, HomeRoom } from "@rivetjs/cdk/home-plan";
import type { DeviceState } from "@rivetjs/cdk/device";
import type { HomeDeviceValue } from "@rivetjs/cdk/home-plan";
import { holderOf, moveFocus, tick } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowLeft, RotateCw } from "lucide";

import { homePlanVariants } from "../../../styles/src/components/home-plan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SegmentItem, SegmentRoot } from "../segment/segment.tsx";
import { HomePicture, known } from "./home-picture.tsx";

const SLOTS = homePlanVariants();

export type HomePlanView = "flat" | "3d";
type Live<T> = T | Signal<T> | (() => T);

interface HomePlanLabels {
  /** Name of the whole. */
  home: string;
  /** The button that leaves a room. */
  back: string;
  turn: string;
  view: string;
  flat: string;
  standing: string;
  off: string;
  open: string;
  closed: string;
  unanswered: string;
}

const LABELS: HomePlanLabels = {
  home: "Home",
  back: "Whole home",
  turn: "Turn the home",
  view: "View",
  flat: "Flat",
  standing: "3D",
  off: "Off",
  open: "Open",
  closed: "Closed",
  unanswered: "No answer",
};

interface HomePlanRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** Rooms, walls, windows, doors, lamps and furniture as plain data. */
  plan: HomePlanShape;
  /** What is true, what was asked and what got no answer, by the id of the device. */
  states?: HomePlanStates;
  /** Id of the open room, `null` for the whole home. */
  room?: Live<string | null>;
  defaultRoom?: string | null;
  onRoomChange?: (room: string | null) => void;
  view?: Live<HomePlanView>;
  /** The page shows it flat at first; it stands up when it has come into view. @default "3d" */
  defaultView?: HomePlanView;
  onViewChange?: (view: HomePlanView) => void;
  /** Five colors in any form CSS knows; everything else is worked out from them. Also as `--home-plan-card`, `--home-plan-floor` and so on. */
  colors?: HomePlanColors;
  /** How much sun comes through the windows, 0 to 1. @default 1 */
  daylight?: number;
  /** Under the name of a room: a temperature. */
  roomText?: (room: HomeRoom) => string | undefined;
  /** What a screen reader hears after the name of a device. */
  deviceText?: (device: HomeDevice, state: DeviceState<HomeDeviceValue> | undefined) => string;
  /** Makes the devices of the open room buttons. */
  onDevicePress?: (id: string, device: HomeDevice) => void;
  /** Flat / 3D and the button that turns. @default true */
  hasControls?: boolean;
  /** Words in another language. */
  labels?: Partial<HomePlanLabels>;
  /** Over the picture. */
  children?: Content;
  class?: string;
}

const NOTHING: HomePlanStates = {};
const BAR = 56;
const read = <T,>(value: Live<T> | undefined): T | undefined => (typeof value === "function" ? (value as () => T)() : value);

const HomePlanRoot = (props: HomePlanRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "colors",
    "daylight",
    "defaultRoom",
    "defaultView",
    "deviceText",
    "hasControls",
    "labels",
    "onDevicePress",
    "onRoomChange",
    "onViewChange",
    "plan",
    "room",
    "roomText",
    "states",
    "style",
    "view",
  ]);
  const { locale } = useLocale();
  const root = createRef<HTMLDivElement>();
  const id = resumedId();
  const labels = (): HomePlanLabels => ({ ...LABELS, ...local.labels });
  const states = (): HomePlanStates => local.states ?? NOTHING;
  const ownRoom = signal<string | null>(untrack(() => local.defaultRoom ?? null));
  const ownView = signal<HomePlanView>(untrack(() => local.defaultView ?? "3d"));
  const room = (): string | null => {
    const given = read(local.room);
    return given === undefined ? ownRoom() : given;
  };
  const view = (): HomePlanView => read(local.view) ?? ownView();
  const opened = (): HomeRoom | undefined => local.plan.rooms.find((candidate) => candidate.id === room());

  /** The button of a room or the one that leads back: what was pressed is gone, so the focus moves on to what replaces it. */
  const focusOn = (selector: string): void => {
    const element = untrack(root);
    const held = element && holderOf(element.ownerDocument);
    if (!element || !held || !element.contains(held)) return;
    queueMicrotask(() => moveFocus(element.querySelector<HTMLElement>(selector)));
  };
  const go = (next: string | null): void => {
    const before = untrack(room);
    if (next === before) return;
    tick(8);
    focusOn(next === null ? `[data-home-plan-room="${CSS.escape(before ?? "")}"]` : "[data-home-plan-back]");
    const given = untrack(() => local.room);
    if (given === undefined) ownRoom.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onRoomChange?.(next);
  };
  const turnInto = (next: HomePlanView): void => {
    if (next === untrack(view)) return;
    tick(8);
    const given = untrack(() => local.view);
    if (given === undefined) ownView.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onViewChange?.(next);
  };

  /** The buttons at the top have this much for themselves. */
  const bar = (): number => (local.hasControls === false ? 0 : BAR);

  let home: HomePlanController | undefined;
  let drawn: HomePlanShape | undefined;
  clientEffect(
    () => {
      const element = root();
      const { plan } = local;
      // Everything the picture depends on, so that this runs again when one of them changes.
      const now = {
        states: states(),
        room: room(),
        is3d: view() === "3d",
        top: bar(),
        daylight: local.daylight,
        colors: Object.values(local.colors ?? {}).join(),
      };
      if (!element) return;
      untrack(() => {
        latest = now;
        if (drawn === plan) return home?.update();
        home?.destroy();
        drawn = plan;
        home = attachHomePlan(element, {
          plan,
          get states() {
            return latest.states;
          },
          get room() {
            return latest.room;
          },
          get is3d() {
            return latest.is3d;
          },
          get top() {
            return latest.top;
          },
          get daylight() {
            return latest.daylight;
          },
        });
      });
    },
    { when: "visible" },
  );
  let latest: { states: HomePlanStates; room: string | null; is3d: boolean; top: number; daylight: number | undefined };
  onCleanup(() => home?.destroy());

  const percent = (share: number): string => share.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  const textOf = (device: HomeDevice): string => {
    const state = states()[device.id];
    if (local.deviceText) return local.deviceText(device, state);
    if (state?.isUnanswered) return labels().unanswered;
    const level = levelOf(state?.value);
    if (device.kind === "door") return level ? labels().open : labels().closed;
    if (level < 0.005) return device.kind === "lamp" ? labels().off : labels().closed;
    return device.kind === "blind" && level > 0.995 ? labels().open : percent(level);
  };
  const seen = () => homeView(local.plan, room());
  const style = (): Record<string, string | number> => {
    const { x, y, width, height } = seen();
    const colors = Object.entries(local.colors ?? {}).flatMap(([name, color]) => (color ? [[`--home-plan-${name}`, color]] : []));
    return {
      ...(typeof local.style === "object" ? (local.style as object) : {}),
      ...Object.fromEntries(colors),
      "--bar": `${bar()}px`,
      "--x": x,
      "--y": y,
      "--width": width,
      "--height": height,
    };
  };
  const card = untrack(() => known(local.colors?.card));
  const floor = untrack(() => known(local.colors?.floor));
  const toneOf = (color: readonly number[] | undefined): string | undefined =>
    color ? ((color[0]! * 0.3 + color[1]! * 0.59 + color[2]! * 0.11) / 255 < 0.45 ? "dark" : "light") : undefined;

  return (
    <div
      role="group"
      aria-label={labels().home}
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-floor-tone={toneOf(floor)}
      data-room={room() ?? undefined}
      data-slot="home-plan"
      data-tone={toneOf(card)}
      style={style()}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || untrack(room) === null) return;
        event.preventDefault();
        event.stopPropagation();
        go(null);
      }}
    >
      {untrack(() => (
        <HomePicture class={SLOTS.picture()} id={id} colors={local.colors} daylight={local.daylight ?? 1} plan={local.plan} room={room()} states={states()} />
      ))}
      <canvas aria-hidden="true" class={SLOTS.canvas()} data-home-plan-canvas="" />
      {local.plan.rooms.map((one) => (
        <button
          type="button"
          aria-label={[one.name, local.roomText?.(one)].filter(Boolean).join(", ")}
          class={SLOTS.room()}
          data-home-plan-room={one.id}
          data-slot="home-plan-room"
          hidden={room() !== null}
          style={{ "--left": one.box[0], "--top": one.box[1], "--right": one.box[2], "--bottom": one.box[3] }}
          onClick={() => go(one.id)}
        />
      ))}
      {local.plan.rooms.map((one) => {
        const [x, y] = one.labelAt ?? [one.box[0] + 12, one.box[1] + 10];
        return (
          <div
            aria-hidden="true"
            class={SLOTS.tag()}
            data-away={room() !== null && room() !== one.id ? "true" : undefined}
            data-home-plan-tag={one.id}
            data-slot="home-plan-tag"
            style={{ "--left": x, "--top": y }}
          >
            {one.name}
            <span class={SLOTS.text()} data-slot="home-plan-text">
              {local.roomText?.(one)}
            </span>
          </div>
        );
      })}
      {local.onDevicePress
        ? homeDevices(local.plan).map((device) =>
            device.room !== undefined && room() === device.room ? (
              <button
                type="button"
                aria-label={`${device.name}, ${textOf(device)}`}
                class={SLOTS.device()}
                data-home-plan-device={device.id}
                data-slot="home-plan-device"
                style={{ "--left": device.at[0], "--top": device.at[1] }}
                onClick={() => {
                  tick(8);
                  local.onDevicePress?.(device.id, device);
                }}
              />
            ) : null,
          )
        : null}
      {opened() ? (
        <button
          type="button"
          aria-label={labels().back}
          class={SLOTS.back()}
          data-home-plan-back=""
          data-home-plan-controls=""
          data-slot="home-plan-back"
          onClick={() => go(null)}
        >
          <Icon icon={ArrowLeft} aria-hidden="true" />
        </button>
      ) : null}
      <span role="status" class={SLOTS.live()}>
        {opened()?.name}
      </span>
      {local.hasControls === false ? null : (
        <div class={SLOTS.controls()} data-home-plan-controls="" data-slot="home-plan-controls">
          <button
            type="button"
            aria-label={labels().turn}
            class={SLOTS.turn()}
            data-slot="home-plan-turn"
            disabled={view() !== "3d"}
            onClick={() => {
              tick(8);
              home?.turnBy(-90);
            }}
          >
            <Icon icon={RotateCw} aria-hidden="true" />
          </button>
          <SegmentRoot
            aria-label={labels().view}
            class={SLOTS.view()}
            size="sm"
            selectedKey={view()}
            onSelectionChange={(key) => turnInto(key as HomePlanView)}
          >
            <SegmentItem id="flat">{labels().flat}</SegmentItem>
            <SegmentItem id="3d">{labels().standing}</SegmentItem>
          </SegmentRoot>
        </div>
      )}
      {local.children}
    </div>
  );
};

export { HomePlanRoot };
export type { HomePlanLabels, HomePlanRootProps };
