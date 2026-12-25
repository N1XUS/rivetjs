// BlindControl: a window with a blind in it. Pull the rail, tilt the slats. Spec: docs/design/specs/2026-12-24-home-components-design.md.
// - The gestures are `attachBlindControl` of `@rivetjs/cdk/blind-control`. Everything that is seen, slats and the light on the floor, is
//   calculated by the stylesheet from `--blind-control-open` and `--blind-control-tilt`: the server draws the window as it is, and a theme
//   or another width needs no script.
// - It never talks to a motor. `value` is what is true, `asked` where the rail was pulled to and the blind is not yet: a pale line. The
//   blind goes to `value` at the speed of a motor, also when the motor only says where it has arrived.
import { attachBlindControl, type BlindControlController } from "@rivetjs/cdk/blind-control";
import { deviceFace, wantedOf } from "@rivetjs/cdk/device";
import { clamp, tick } from "@rivetjs/cdk/gestures";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { blindControlVariants } from "../../../styles/src/components/blind-control/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { StatusLine } from "../../utils/status-line.tsx";

const SLOTS = blindControlVariants();

/** Every word of the blind. */
interface BlindControlLabels {
  open: string;
  closed: string;
  /** By default "40% open", with the number in the language of the page. */
  level: (percent: string) => string;
  opening: string;
  closing: string;
  /** Name of the slats, after the name of the blind. */
  slats: string;
  unanswered: string;
  retry: string;
}

const LABELS: BlindControlLabels = {
  open: "Open",
  closed: "Closed",
  level: (percent) => `${percent} open`,
  opening: "Going up",
  closing: "Coming down",
  slats: "Slats",
  unanswered: "No answer",
  retry: "Try again",
};

interface BlindControlStop {
  name: string;
  /** 0 closed, 1 open. */
  value: number;
}

const STOPS: readonly BlindControlStop[] = [
  { name: "Open", value: 1 },
  { name: "Half", value: 0.5 },
  { name: "Closed", value: 0 },
];

type Live = number | Signal<number> | (() => number);

interface BlindControlRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** Name of the blind: "Living room blind". */
  label: string;
  /** How far it is open, 0 to 1. An accessor or a two-way Signal. */
  value?: Live;
  /** @default 1 */
  defaultValue?: number;
  /** Where it was asked to go and is not yet. */
  asked?: number | (() => number | undefined);
  /** The motor did not answer. `value` is still what is true. */
  isUnanswered?: boolean | (() => boolean);
  /** With every step of the finger. */
  onChange?: (value: number) => void;
  /** The finger is up, or a key or a button was pressed. */
  onChangeEnd?: (value: number) => void;
  /** "Try again" was pressed. */
  onRetry?: () => void;
  /** How far the slats are shut: 0 lets the light through, 1 covers the window. An accessor or a two-way Signal. */
  tilt?: Live;
  /** @default 0.25 */
  defaultTilt?: number;
  onTiltChange?: (tilt: number) => void;
  /** The slats stand still, on a quarter. */
  onTiltChangeEnd?: (tilt: number) => void;
  /** Address of a picture of what is outside. By default the sky. */
  view?: string;
  /** How much of the way the motor does in a second. The blind goes to `value` like this. @default 0.62 */
  speed?: number;
  /** Buttons below. `[]`: none. @default Open, Half, Closed */
  stops?: readonly BlindControlStop[];
  /** Words in another language. */
  labels?: Partial<BlindControlLabels>;
  isDisabled?: boolean;
  class?: string;
}

const SLATS = Array.from({ length: 15 }, (_, index) => index);
/** The way of the rail, in pixels: the height of the window less a pile of slats. As in the stylesheet. */
const TRAVEL = 174;
const read = <T,>(value: T | (() => T) | undefined): T | undefined => (typeof value === "function" ? (value as () => T)() : value);
/** The motor is this close to where it was asked to go: say where, not that it moves. */
const NEAR = 0.03;
/** Milliseconds a blind that is on its way needs to be at the hand. */
const CATCH = 160;

const BlindControlRoot = (props: BlindControlRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asked",
    "class",
    "defaultTilt",
    "defaultValue",
    "isDisabled",
    "isUnanswered",
    "label",
    "labels",
    "onChange",
    "onChangeEnd",
    "onRetry",
    "onTiltChange",
    "onTiltChangeEnd",
    "speed",
    "stops",
    "tilt",
    "value",
    "view",
  ]);
  const { locale } = useLocale();
  const own = signal(untrack(() => local.defaultValue ?? 1));
  const ownTilt = signal(untrack(() => local.defaultTilt ?? 0.25));
  const share = (value: number): number => clamp(value, 0, 1);
  const truth = (): number => share(read(local.value as number | (() => number) | undefined) ?? own());
  const tilt = (): number => share(read(local.tilt as number | (() => number) | undefined) ?? ownTilt());
  const state = () => ({ value: truth(), asked: read(local.asked), isUnanswered: read(local.isUnanswered) });
  const wanted = computed((): number => share(wantedOf(state())));
  const face = computed(() => deviceFace(state()));
  const labels = (): BlindControlLabels => ({ ...LABELS, ...local.labels });
  const isHeld = signal(false);
  const percent = (value: number): string => value.toLocaleString(locale, { style: "percent", maximumFractionDigits: 0 });
  const place = (value: number): string => (value < 0.005 ? labels().closed : value > 0.995 ? labels().open : labels().level(percent(value)));
  const words = (): string => {
    const [is, wish] = [truth(), wanted()];
    if (face() === "unanswered") return labels().unanswered;
    return face() === "asked" && !isHeld() && Math.abs(wish - is) > NEAR ? (wish > is ? labels().opening : labels().closing) : place(wish);
  };

  const put = (next: number): void => {
    const given = untrack(() => local.value);
    if (given === undefined) own.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onChange?.(next);
  };
  const go = (next: number): void => {
    put(next);
    local.onChangeEnd?.(next);
  };
  const putTilt = (next: number): void => {
    const given = untrack(() => local.tilt);
    if (given === undefined) ownTilt.set(next);
    else if (typeof given === "function" && "set" in given) given.set(next);
    local.onTiltChange?.(next);
  };

  const scene = createRef<HTMLDivElement>();
  const pane = createRef<HTMLDivElement>();
  // The numbers the page was sent with. From here on they are written below: the blind by the time a motor needs, the slats by a spring.
  const first = { open: signal(untrack(truth)), tilt: signal(untrack(tilt)) };
  let blind: BlindControlController | undefined;
  /** Until then a blind that was on its way comes to the hand that took it. */
  let caught = 0;
  const attach = (): BlindControlController | undefined =>
    untrack(() => {
      const element = pane();
      if (!element) return undefined;
      return (blind ??= attachBlindControl(element, {
        level: () => untrack(wanted),
        tilt: first.tilt(),
        travel: () => TRAVEL,
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        onLevel(next) {
          if (!untrack(isHeld)) caught = performance.now() + (Math.abs(shown() - untrack(wanted)) > NEAR ? CATCH : 0);
          isHeld.set(true);
          put(Math.round(next * 100) / 100);
        },
        onLevelEnd() {
          isHeld.set(false);
          local.onChangeEnd?.(untrack(wanted));
        },
        drawTilt: (next) => scene()?.style.setProperty("--blind-control-tilt", next.toFixed(4)),
        onTilt: putTilt,
        onTiltEnd: (next) => local.onTiltChangeEnd?.(next),
      }));
    });
  /** Where the blind is drawn, also on its way. */
  const shown = (): number => parseFloat(getComputedStyle(untrack(scene)!).getPropertyValue("--blind-control-open"));
  clientEffect(
    () => {
      const next = truth();
      const element = scene();
      if (!element) return;
      untrack(() => {
        // Without a device the hand moves the blind itself. A device tells where it is: it goes there as fast as a motor.
        const time =
          isHeld() && read(local.asked) === undefined ? Math.max(0, caught - performance.now()) : (Math.abs(next - shown()) / (local.speed ?? 0.62)) * 1000;
        element.style.setProperty("--blind-control-time", `${Math.round(time)}ms`);
        element.style.setProperty("--blind-control-open", next.toFixed(4));
      });
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const next = tilt();
      attach()?.tiltTo(next);
    },
    { when: "interaction" },
  );
  onCleanup(() => blind?.destroy());

  const keyTilt = (way: number): void => {
    const next = clamp(Math.round((untrack(tilt) + way * 0.25) * 4) / 4, 0, 1);
    putTilt(next);
    local.onTiltChangeEnd?.(next);
  };
  const key = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const now = untrack(wanted);
    const level = {
      ArrowUp: Math.round(now * 10 + 1) / 10,
      ArrowDown: Math.round(now * 10 - 1) / 10,
      PageUp: now + 0.25,
      PageDown: now - 0.25,
      Home: 0,
      End: 1,
    }[event.key];
    const way = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (level === undefined && !way) return;
    event.preventDefault();
    if (level !== undefined) go(share(Math.round(level * 100) / 100));
    else keyTilt(way! * (getComputedStyle(event.currentTarget as Element).direction === "rtl" ? -1 : 1));
  };
  const stops = (): readonly BlindControlStop[] => local.stops ?? STOPS;
  return (
    <div
      {...rest}
      role="group"
      aria-label={local.label}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-face={face()}
      data-slot="blind-control"
    >
      <div
        ref={scene}
        class={SLOTS.scene()}
        data-slot="blind-control-scene"
        style={{ "--blind-control-open": first.open().toFixed(4), "--blind-control-tilt": first.tilt().toFixed(4) }}
      >
        <div aria-hidden="true" class={SLOTS.floor()}>
          <i class={SLOTS.light()} data-part="gap" />
          {SLATS.map((index) => (
            <i class={SLOTS.light()} data-part={index === SLATS.length - 1 ? "last" : undefined} style={{ "--i": String(index) }} />
          ))}
        </div>
        <div
          ref={pane}
          class={SLOTS.window()}
          data-blind-window=""
          data-slot="blind-control-window"
          style={{ "--blind-control-asked": wanted().toFixed(4) }}
          onPointerDown={(event) => attach()?.press(event)}
        >
          {local.view ? <img alt="" class={SLOTS.view()} data-slot="blind-control-view" draggable={false} src={local.view} /> : null}
          <div aria-hidden="true" class={SLOTS.slats()}>
            {SLATS.map((index) => (
              <i class={SLOTS.slat()} data-part={index === SLATS.length - 1 ? "last" : undefined} style={{ "--i": String(index) }} />
            ))}
            <i class={SLOTS.cords()} />
            <i class={SLOTS.rail()} />
          </div>
          <div aria-hidden="true" class={SLOTS.pull()} data-blind-rail="" data-slot="blind-control-rail">
            <i class={SLOTS.line()} />
            <i class={SLOTS.grip()} />
          </div>
          <input
            type="range"
            aria-label={local.label}
            aria-orientation="vertical"
            aria-valuetext={face() === "unanswered" ? `${labels().unanswered}, ${place(truth())}` : place(wanted())}
            class={SLOTS.input()}
            data-rk="ArrowUp ArrowDown ArrowLeft ArrowRight PageUp PageDown Home End"
            data-slot="blind-control-input"
            disabled={local.isDisabled}
            max={1}
            min={0}
            step={0.01}
            value={wanted()}
            onInput={(event) => go(event.currentTarget.valueAsNumber)}
            onKeyDown={key}
          />
          <input
            type="range"
            aria-label={`${local.label}: ${labels().slats}`}
            aria-valuetext={percent(tilt())}
            class={SLOTS.input()}
            data-slot="blind-control-tilt-input"
            disabled={local.isDisabled}
            max={1}
            min={0}
            step={0.25}
            value={Math.round(tilt() * 4) / 4}
            onInput={(event) => {
              putTilt(event.currentTarget.valueAsNumber);
              local.onTiltChangeEnd?.(event.currentTarget.valueAsNumber);
            }}
          />
        </div>
      </div>
      <div class={SLOTS.status()} data-slot="blind-control-status">
        <StatusLine words={words()} isInstant={isHeld()} />
        {face() === "unanswered" && local.onRetry ? (
          <button type="button" class={SLOTS.retry()} data-slot="blind-control-retry" onClick={() => local.onRetry?.()}>
            {labels().retry}
          </button>
        ) : null}
        <span role="status" class={SLOTS.live()}>
          {face() === "unanswered" ? `${local.label}: ${labels().unanswered}` : ""}
        </span>
      </div>
      {stops().length ? (
        <div class={SLOTS.stops()} data-slot="blind-control-stops">
          {stops().map((stop) => (
            <button
              type="button"
              aria-pressed={Math.abs(wanted() - stop.value) < 0.01 ? "true" : "false"}
              class={SLOTS.stop()}
              data-slot="blind-control-stop"
              disabled={local.isDisabled}
              onClick={() => {
                tick(8);
                go(stop.value);
              }}
            >
              {stop.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
};

export { BlindControlRoot };
export type { BlindControlLabels, BlindControlRootProps, BlindControlStop };
