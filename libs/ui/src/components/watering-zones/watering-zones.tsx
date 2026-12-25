// WateringZones: what the garden gets tonight. One lane for each zone on one time axis, the pump and its rests, the garden as a map.
// Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - The forecast is `planWatering` of `@rivetjs/cdk/watering`, a pure function: pauses, soaking and rests of the pump are seen before they
//   happen. What really happens comes from the app as `progress`; no clock here pretends that a valve answered.
// - Lanes and the lines of the pump are `attachWateringLanes`, the map is `attachHomeMap` with `createWaterScene`. This file is markup and
//   words.
import { timeText } from "@rivetjs/cdk/day-axis";
import { tick } from "@rivetjs/cdk/gestures";
import { attachHomeMap, homeMapShape, type HomeMapController, type HomePlanShape } from "@rivetjs/cdk/home-plan";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { I18nProvider } from "@rivetjs/cdk/i18n-provider";
import { resumedId } from "@rivetjs/cdk/id";
import {
  attachWateringLanes,
  createWaterScene,
  knobPlaces,
  knobTransform,
  PRESSURE_VIEW,
  pressureAt,
  pressureLine,
  pressurePath,
  pressurePlace,
  wateringDot,
  wateringMarks,
  wateringMinutes,
  wateringPicture,
  type WateringLanes,
  type WateringPlan,
  type WateringProgress,
  type WateringSettings,
  type WateringZone,
  type WaterScene,
} from "@rivetjs/cdk/watering";
import { Icon } from "@rivetjs/kit/icon";
import { batch, computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Droplets, Map as MapIcon, SlidersHorizontal, Square } from "lucide";

import { wateringZonesVariants } from "../../../styles/src/components/watering-zones/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { HOME_MAP, HomeMap, homeMapColors, homeMapStyle, type HomeMapColors } from "../home-plan/home-map.tsx";
import { NumberStepperRoot } from "../number-stepper/number-stepper.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = wateringZonesVariants();
const MINUTE = 60_000;

interface WateringZonesLabels {
  /** At a zone without water. */
  off: string;
  pump: string;
  /** Names of the handles on the lines of the pump. */
  goAt: string;
  stopAt: string;
  /** Name of a lane: minutes of this zone. */
  minutes: (zone: string) => string;
  season: string;
  gap: string;
  noGap: string;
  rest: string;
  portion: string;
  allAtOnce: string;
  soak: string;
  start: string;
  stop: string;
  goOn: string;
  again: string;
  anyway: string;
  settings: string;
  garden: string;
  /** Sentences. Numbers and times come written in the language of the page. */
  allOff: string;
  tonight: (from: string, to: string, rests: number) => string;
  lines: (stopAt: string, goAt: string) => string;
  zone: (name: string, minutes: string, litres: string | undefined, parts: number) => string;
  zoneOff: (name: string) => string;
  watering: (name: string, left: string, end: string) => string;
  pausing: (next: string) => string;
  soaking: (next: string) => string;
  resting: (pressure: string, goAt: string) => string;
  /** The pressure is back, but the pump has to rest a little longer. */
  back: (left: string) => string;
  stopped: (after: string, left: string) => string;
  done: (at: string, litres: string | undefined) => string;
  failed: (pressure: string, after: string) => string;
  unanswered: string;
}

const LABELS: WateringZonesLabels = {
  off: "Off",
  pump: "Pump",
  goAt: "Goes on at",
  stopAt: "Stops at",
  minutes: (zone) => `${zone}, minutes`,
  season: "Season",
  gap: "Between zones",
  noGap: "No pause",
  rest: "Pump rests",
  portion: "At a time",
  allAtOnce: "All at once",
  soak: "Then soaks",
  start: "Water now",
  stop: "Stop",
  goOn: "Go on",
  again: "Try again",
  anyway: "Water anyway",
  settings: "Season, pauses and pump",
  garden: "Show the garden",
  allOff: "All zones are off",
  tonight: (from, to, rests) => `${from} to ${to}${rests ? `, pump rests ${rests === 1 ? "once" : rests === 2 ? "twice" : `${rests} times`}` : ""}`,
  lines: (stopAt, goAt) => `Stops at ${stopAt}, goes on at ${goAt}`,
  zone: (name, minutes, litres, parts) => `${name}: ${minutes}${litres ? `, ${litres}` : ""}${parts > 1 ? `, in ${parts} parts` : ""}`,
  zoneOff: (name) => `${name} is off`,
  watering: (name, left, end) => `${name}, ${left} left. Done at ${end}`,
  pausing: (next) => `Pause, then ${next}`,
  soaking: (next) => `Soaking, then ${next}`,
  resting: (pressure, goAt) => `Pump rests at ${pressure}, goes on at ${goAt}`,
  back: (left) => `Pump is back, goes on in ${left}`,
  stopped: (after, left) => `Stopped after ${after}, ${left} to go`,
  done: (at, litres) => `Done at ${at}${litres ? `, ${litres}` : ""}`,
  failed: (pressure, after) => `Pump still at ${pressure} after ${after}, watering stopped`,
  unanswered: "The controller did not answer",
};

interface WateringZonesRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** In the order they get water. `minutes: 0` is off. */
  zones: readonly WateringZone[];
  /** Pause between zones, season and the pump. Without `pump` there is no pressure, and pauses go by time alone. */
  settings: WateringSettings;
  /** When it will begin, or when it has begun: milliseconds since 1970. */
  startsAt: number;
  /** What the controller reports. Left out, nothing has begun. */
  progress?: WateringProgress;
  /** Nothing is watered tonight, and why: "8 mm of rain by noon". */
  skip?: { text: string; isRain?: boolean };
  /** A home with a `garden` whose zones have the same ids. Left out, there is no map. */
  plan?: HomePlanShape;
  colors?: HomeMapColors;
  /** Minutes were changed: with every minute under a finger, and once more when it is let go. */
  onZonesChange?: (zones: readonly WateringZone[]) => void;
  /** The change is over: send it to the controller now. */
  onZonesChangeEnd?: (zones: readonly WateringZone[]) => void;
  onSettingsChange?: (settings: WateringSettings) => void;
  onSettingsChangeEnd?: (settings: WateringSettings) => void;
  /** Start, or go on after a stop. While a returned promise is open the button is pale; if it fails, the controller did not answer. */
  onStart?: () => unknown;
  onStop?: () => unknown;
  /** The button of an evening that is skipped. */
  onWaterAnyway?: () => unknown;
  /** The most minutes of a zone. @default 30 */
  maxMinutes?: number;
  /** Where the garden is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** @default the nearest I18nProvider */
  locale?: string;
  labels?: Partial<WateringZonesLabels>;
  class?: string;
}

const percent = (share: number): string => `${+(share * 100).toFixed(3)}%`;
/** What is looked at in words: a zone, a line of the pump. */
interface Held {
  zone?: string;
  line?: "stopAt" | "goAt";
}
const ALL = "*";

const WateringZonesRoot = (props: WateringZonesRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "colors",
    "labels",
    "locale",
    "maxMinutes",
    "onSettingsChange",
    "onSettingsChangeEnd",
    "onStart",
    "onStop",
    "onWaterAnyway",
    "onZonesChange",
    "onZonesChangeEnd",
    "plan",
    "progress",
    "settings",
    "skip",
    "startsAt",
    "style",
    "timeZone",
    "zones",
  ]);
  const near = useLocale().locale;
  const id = resumedId();
  const time = createRef<HTMLDivElement>();
  const stage = createRef<HTMLDivElement>();
  const panel = createRef<HTMLDivElement>();
  const words = <K extends keyof WateringZonesLabels>(key: K): WateringZonesLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const most = (): number => local.maxMinutes ?? 30;

  /** A change after the end is a new evening: what has happened does not count for it. */
  const old = signal<WateringProgress | undefined>(undefined);
  const progress = (): WateringProgress | undefined => (local.progress === old() ? undefined : local.progress);
  const isRunning = (): boolean => /^(water|pause|rest)$/.test(progress()?.state ?? "");
  const isLocked = (): boolean => isRunning() || !!local.skip;
  const picture = computed(() => wateringPicture({ zones: local.zones, settings: local.settings, progress: progress() }));
  const plan = (): WateringPlan => picture().plan;
  const need = (zone: WateringZone): number => wateringMinutes(zone, local.settings);
  const total = (): number => local.zones.reduce((sum, zone) => sum + need(zone), 0);

  /* Words */
  const clock = (minute: number): string => timeText(local.startsAt + minute * MINUTE, locale(), local.timeZone);
  const unit = (value: number, name: string, digits = 0): string =>
    cachedIntl(Intl.NumberFormat, locale(), {
      style: "unit",
      unit: name,
      unitDisplay: "short",
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }).format(value);
  const minutes = (value: number): string => unit(value, "minute");
  const left = (value: number): string => minutes(Math.max(1, Math.ceil(value - 0.01)));
  const litres = (value: number): string | undefined => (value > 0 ? unit(Math.round(value), "liter") : undefined);
  // `Intl` knows no bar.
  const bar = (value: number): string =>
    `${cachedIntl(Intl.NumberFormat, locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(value)}\u00a0bar`;
  const nameOf = (zone: string | undefined): string => local.zones.find((one) => one.id === zone)?.name ?? "";
  const pressure = (): number => {
    const pump = local.settings.pump;
    return pump ? (progress()?.pressures?.at(-1)?.[1] ?? pump.full ?? 4) : 0;
  };

  const answer = createAnswer<"start" | "stop">();
  const held = signal<Held | null>(null);
  /** What the place of the map shows: nothing else, the settings of all, or those of one zone. */
  const view = signal<string | null>(null);
  const viewed = (): WateringZone | undefined => local.zones.find((zone) => zone.id === view());
  const chosen = (): string | undefined => held()?.zone ?? viewed()?.id;
  /** What the settings show. They keep it while they go. */
  let kept: string | null = null;
  const page = computed(() => (kept = view() ?? kept));
  const paged = (): WateringZone | undefined => local.zones.find((zone) => zone.id === page());

  const running = (now: WateringProgress): string => {
    const { pump } = local.settings;
    if (now.state === "rest" && pump) {
      const isBack = pressure() >= pump.goAt - 0.001;
      return isBack ? words("back")(left(pump.rest - (now.at - now.since))) : words("resting")(bar(pressure()), bar(pump.goAt));
    }
    if (now.state === "water") return words("watering")(nameOf(now.zone), left(now.left[now.zone ?? ""] ?? 0), clock(plan().end));
    const next = plan().steps.find((step) => step.zone !== undefined && step.from >= now.at - 0.01);
    return words(!next || next.from - now.since <= local.settings.gap + 0.1 ? "pausing" : "soaking")(nameOf(next?.zone));
  };
  const sentence = (): string => {
    const now = progress();
    const { pump } = local.settings;
    if (answer.isUnanswered()) return words("unanswered");
    if (local.skip) return local.skip.text;
    if (now?.state === "failed") return words("failed")(bar(pressure()), minutes(Math.round(now.at - now.since)));
    if (held()?.line && pump) return words("lines")(bar(pump.stopAt), bar(pump.goAt));
    if (now && isRunning()) return running(now);
    const zone = local.zones.find((one) => one.id === chosen());
    if (zone) {
      const value = need(zone);
      const parts = plan().steps.filter((step) => step.zone === zone.id).length;
      return value ? words("zone")(zone.name, minutes(value), litres(value * (zone.flow ?? 0)), parts) : words("zoneOff")(zone.name);
    }
    if (!total()) return words("allOff");
    if (now?.state === "done") return words("done")(clock(now.at), litres(plan().litres));
    if (now?.state === "stopped") return words("stopped")(left(now.at), left(plan().end - now.at));
    return words("tonight")(clock(0), clock(plan().end), plan().rests);
  };
  const isBad = (): boolean => answer.isUnanswered() || (progress()?.state === "failed" && !local.skip);
  /** What has to be said aloud without being asked. */
  const news = (): string => {
    const state = progress()?.state;
    return isBad() || local.skip || state === "rest" || state === "done" ? sentence() : "";
  };
  const goText = (): string => {
    if (isRunning()) return words("stop");
    if (local.skip) return words("anyway");
    const state = progress()?.state;
    return words(state === "failed" ? "again" : state === "stopped" ? "goOn" : "start");
  };
  const go = (): void => {
    tick(10);
    batch(() => {
      held.set(null);
      if (isRunning()) answer.wait("stop", local.onStop?.());
      else if (local.skip) answer.wait("start", local.onWaterAnyway?.());
      else answer.wait("start", local.onStart?.());
    });
  };

  /* Changes */
  const renew = (): void => {
    if (local.progress && !isRunning()) old.set(local.progress);
  };
  const change = (zone: string, to: Partial<WateringZone>, isDone = true): void => {
    const next = local.zones.map((one) => (one.id === zone ? { ...one, ...to } : one));
    renew();
    local.onZonesChange?.(next);
    if (isDone) local.onZonesChangeEnd?.(next);
  };
  const adjust = (to: Partial<WateringSettings>, isDone = true): void => {
    const next = { ...local.settings, ...to };
    renew();
    local.onSettingsChange?.(next);
    if (isDone) local.onSettingsChangeEnd?.(next);
  };
  const open = (next: string | null): void => {
    tick(8);
    view.set(next);
  };

  /* The map and the settings take turns. Focus on the one that goes would fall out of the component, and Escape with it. */
  let stood = untrack(view);
  clientEffect(
    () => {
      const next = view();
      const [settings, map] = [panel(), stage()];
      if (next === stood || !settings) return;
      const [comes, goes] = next === null ? [map, settings] : [settings, map];
      const zone = next ?? stood;
      stood = next;
      const { activeElement, body } = settings.ownerDocument;
      // Safari gives a pressed button no focus: it is on the body then.
      if (!comes || (activeElement && activeElement !== body && !goes?.contains(activeElement))) return;
      comes.inert = false;
      const target = next === null ? [...comes.querySelectorAll<HTMLElement>("[data-home-map-part]")].find((part) => part.dataset.homeMapPart === zone) : comes;
      // The ring is for keys: from nowhere it was a finger on the ground.
      const isByFinger = !activeElement || activeElement === body;
      target?.focus({ preventScroll: true, ...(isByFinger ? { focusVisible: false } : {}) } as FocusOptions);
    },
    { when: "interaction" },
  );

  /* Time axis */
  let lanes: WateringLanes | undefined;
  const attach = (): WateringLanes | undefined =>
    untrack(() => {
      const element = time();
      if (!element) return undefined;
      return (lanes ??= attachWateringLanes(element, {
        get zones() {
          return shown[0];
        },
        get settings() {
          return shown[1];
        },
        get progress() {
          return shown[2];
        },
        get isLocked() {
          return untrack(isLocked);
        },
        get most() {
          return untrack(most);
        },
        time: (minute) => untrack(() => clock(minute)),
        onMinutes: (zone, value, isDone) => change(zone, { minutes: value }, isDone),
        onOpen: (zone) => open(untrack(view) === zone ? null : zone),
        onPump: (pump, isDone) => adjust({ pump }, isDone),
        onHold: (what) => held.set(what),
      }));
    });
  const facts = () => [local.zones, local.settings, progress(), local.startsAt, locale(), local.timeZone] as const;
  let shown = untrack(facts);
  clientEffect(
    () => {
      const next = facts();
      if (next.every((value, i) => value === shown[i])) return;
      // A change that wakes a cold axis finds it as the page showed it.
      const attached = attach();
      shown = next;
      attached?.refresh();
    },
    { when: "interaction" },
  );

  /* Map */
  let map: HomeMapController | undefined;
  let scene: WaterScene | undefined;
  let wasRain = untrack(() => !!local.skip?.isRain);
  clientEffect(
    () => {
      const element = stage();
      const now = progress();
      const isRain = !!local.skip?.isRain;
      // Everything the water depends on.
      void [local.zones, local.settings, chosen(), view()];
      const { plan: home } = local;
      if (!element || !home) return;
      untrack(() => {
        if (!map) {
          scene = createWaterScene(home, (zone) =>
            untrack(() => {
              const one = local.zones.find((candidate) => candidate.id === zone);
              if (!one) return undefined;
              const [state, wants, pick] = [progress(), need(one), chosen()];
              const isOn = state?.state === "water" && state.zone === zone;
              const { pump } = local.settings;
              return {
                flow: isOn ? (pump ? Math.min(1, Math.max(0.12, (pressure() - 0.7) / 1.9)) : 0.8) : 0,
                wet: local.skip?.isRain ? 1 : wants ? Math.min(1, Math.max(0, 1 - (state?.left[zone] ?? wants) / wants)) : 0,
                isPlanned: wants > 0 && !local.skip,
                isSelected: pick === zone,
                isPale: pick !== undefined && pick !== zone,
              };
            }),
          );
          map = attachHomeMap(element, {
            plan: home,
            place: "garden",
            step: (delta) => scene!.step(delta),
            under: (context, look) => scene!.under(context, look),
            over: (context, look) => scene!.over(context, look),
            onPress: (zone) => untrack(() => local.zones.some((one) => one.id === zone) && open(zone)),
          });
        }
        if (isRain !== wasRain) scene!.rain(isRain);
        wasRain = isRain;
        void now;
        map.wake();
      });
    },
    { when: "visible" },
  );
  onCleanup(() => {
    lanes?.destroy();
    map?.destroy();
  });

  /* The first picture. From here on the cdk writes. */
  const first = untrack(() => {
    const { pieces, span, plan: evening } = picture();
    const { pump } = local.settings;
    const at = progress()?.at ?? 0;
    return {
      pieces,
      span,
      now: Math.min(1, at / span),
      isFailed: progress()?.state === "failed",
      since: Math.min(1, (progress()?.since ?? 0) / span),
      marks: wateringMarks(span).map((minute) => ({ x: percent(minute / span), text: clock(minute) })),
      clock: clock(at),
      isLive: progress() !== undefined,
      aspect: local.plan ? homeMapShape(local.plan, ["garden"]) : 1,
      pump: pump && {
        path: pressurePath(pressureLine(evening, span, pump), pump),
        high: pressurePlace(pump.goAt, pump),
        low: pressurePlace(pump.stopAt, pump),
        knobs: knobPlaces(pump),
        dot: wateringDot(Math.min(1, at / span), pressurePlace(progress()?.pressures?.at(-1)?.[1] ?? pressureAt(evening, at, pump), pump)),
      },
    };
  });
  /** Between two times, as a share of the axis, and room for one of them in em: where they would touch, every other one goes. */
  const room = computed(() => {
    const { span } = picture();
    const [, next = span] = wateringMarks(span);
    return { "--watering-zones-gap": +(next / span).toFixed(3), "--watering-zones-room": +(clock(next).length * 0.93 + 0.5).toFixed(2) };
  });
  const until = first.isFailed ? first.since : first.now;
  const pieceRects = (zone: string | undefined) =>
    first.pieces
      .filter((piece) => piece.zone === zone)
      .map(({ from, to }) => <rect height="100%" width={percent((to - from) / first.span)} x={percent(from / first.span)} y="0" />);
  const endOf = (zone: string): string => percent((first.pieces.findLast((piece) => piece.zone === zone)?.to ?? 0) / first.span);
  /** The last piece is wide enough for the handle at its end. */
  const hasGrip = (zone: string): boolean => {
    const last = first.pieces.findLast((piece) => piece.zone === zone);
    return !!last && ((last.to - last.from) / first.span) * 260 >= 12;
  };
  const hasPump = (): boolean => local.settings.pump !== undefined;
  const isOpen = (): boolean => view() !== null;

  return (
    <div
      role="group"
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-locked={isLocked() ? "true" : undefined}
      data-skipped={local.skip ? "true" : undefined}
      data-slot="watering-zones"
      style={{ ...(typeof local.style === "object" ? (local.style as object) : {}), ...homeMapColors(local.colors) }}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !untrack(isOpen)) return;
        event.stopPropagation();
        open(null);
      }}
    >
      <div class={SLOTS.stage()} data-open={isOpen() ? "" : undefined} data-has-map={local.plan ? "" : undefined}>
        {untrack(() => local.plan) ? (
          <div ref={stage} class={`${HOME_MAP.root} ${SLOTS.map()}`} inert={isOpen()} style={{ aspectRatio: first.aspect }}>
            <HomeMap aspect={first.aspect} colors={untrack(() => local.colors)} place="garden" plan={untrack(() => local.plan!)}>
              {(local.plan?.garden?.zones ?? []).map((zone) => (
                <button
                  type="button"
                  aria-expanded={view() === zone.id}
                  class={HOME_MAP.part}
                  data-home-map-part={zone.id}
                  style={homeMapStyle(local.plan!, "garden", first.aspect, zone.box)}
                  onClick={() => open(zone.id)}
                >
                  <span class={HOME_MAP.partName}>{nameOf(zone.id) || zone.name}</span>
                </button>
              ))}
            </HomeMap>
          </div>
        ) : null}
        <div
          ref={panel}
          role="group"
          aria-label={page() === ALL ? words("settings") : (paged()?.name ?? words("settings"))}
          class={SLOTS.settings()}
          inert={!isOpen()}
          tabIndex={-1}
        >
          <I18nProvider locale={locale()}>
            {page() === ALL ? (
              <>
                <div class={SLOTS.setting()}>
                  <span aria-hidden="true">{words("season")}</span>
                  <NumberStepperRoot
                    aria-label={words("season")}
                    size="lg"
                    formatOptions={{ style: "percent" }}
                    isDisabled={isLocked()}
                    maxValue={2}
                    minValue={0.1}
                    step={0.1}
                    value={local.settings.season}
                    valueLabel={() => undefined}
                    onChange={(value: number) => adjust({ season: value })}
                  />
                </div>
                <div class={SLOTS.setting()}>
                  <span aria-hidden="true">{words("gap")}</span>
                  <NumberStepperRoot
                    aria-label={words("gap")}
                    size="lg"
                    formatOptions={{ style: "unit", unit: "minute" }}
                    maxValue={60}
                    minValue={0}
                    value={local.settings.gap}
                    valueLabel={(value: number) => (value ? undefined : words("noGap"))}
                    onChange={(value: number) => adjust({ gap: value })}
                  />
                </div>
                {hasPump() ? (
                  <div class={SLOTS.setting()}>
                    <span aria-hidden="true">{words("rest")}</span>
                    <NumberStepperRoot
                      aria-label={words("rest")}
                      size="lg"
                      formatOptions={{ style: "unit", unit: "minute" }}
                      maxValue={60}
                      minValue={1}
                      value={local.settings.pump?.rest ?? 1}
                      valueLabel={() => undefined}
                      onChange={(value: number) => local.settings.pump && adjust({ pump: { ...local.settings.pump, rest: value } })}
                    />
                  </div>
                ) : null}
              </>
            ) : paged() ? (
              <>
                <div class={SLOTS.setting()}>
                  <span aria-hidden="true">{paged()?.name}</span>
                  <NumberStepperRoot
                    aria-label={words("minutes")(paged()?.name ?? "")}
                    size="lg"
                    formatOptions={{ style: "unit", unit: "minute" }}
                    isDisabled={isLocked()}
                    maxValue={most()}
                    minValue={0}
                    value={paged()?.minutes ?? 0}
                    valueLabel={(value: number) => (value ? undefined : words("off"))}
                    onChange={(value: number) => change(page()!, { minutes: value })}
                  />
                </div>
                <div class={SLOTS.setting()}>
                  <span aria-hidden="true">{words("portion")}</span>
                  <NumberStepperRoot
                    aria-label={words("portion")}
                    size="lg"
                    formatOptions={{ style: "unit", unit: "minute" }}
                    isDisabled={isLocked() || (paged()?.minutes ?? 0) < 2}
                    maxValue={Math.max(1, paged()?.minutes ?? 1)}
                    minValue={1}
                    value={portionOf(paged())}
                    valueLabel={(value: number) => (value >= Math.max(1, untrack(paged)?.minutes ?? 1) ? words("allAtOnce") : undefined)}
                    onChange={(value: number) => change(page()!, { portion: value >= (paged()?.minutes ?? 0) ? undefined : value })}
                  />
                </div>
                <div class={SLOTS.setting()}>
                  <span aria-hidden="true">{words("soak")}</span>
                  <NumberStepperRoot
                    aria-label={words("soak")}
                    size="lg"
                    formatOptions={{ style: "unit", unit: "minute" }}
                    isDisabled={isLocked() || portionOf(paged()) >= (paged()?.minutes ?? 0)}
                    maxValue={60}
                    minValue={1}
                    value={paged()?.soak ?? 10}
                    valueLabel={() => undefined}
                    onChange={(value: number) => change(page()!, { soak: value })}
                  />
                </div>
              </>
            ) : null}
          </I18nProvider>
        </div>
      </div>

      <div class={SLOTS.line()} data-bad={isBad() ? "true" : undefined}>
        <TextSwapRoot animation="status" dir="auto">
          {sentence()}
        </TextSwapRoot>
      </div>
      <span class={SLOTS.live()} role="status">
        {news()}
      </span>

      <div
        ref={time}
        class={SLOTS.time()}
        data-live={first.isLive ? "" : undefined}
        data-watering-time=""
        style={{ "--watering-zones-count": local.zones.length }}
        onKeyDown={(event) => attach()?.key(event)}
        onPointerDown={(event) => attach()?.press(event)}
      >
        <div aria-hidden="true" class={SLOTS.back()} data-watering-track="">
          <svg>
            <defs>
              <clipPath id={`${id}-done`}>
                <rect data-watering-done="" height="200%" width={percent(first.now)} x="0" y="-50%" />
              </clipPath>
            </defs>
            <g class={SLOTS.rests()} data-watering-rests="">
              {pieceRects(undefined)}
            </g>
          </svg>
        </div>
        {local.zones.map((zone, i) => (
          <div
            role="slider"
            aria-disabled={isLocked() ? "true" : undefined}
            aria-label={words("minutes")(zone.name)}
            aria-valuemax={most()}
            aria-valuemin={0}
            aria-valuenow={zone.minutes}
            aria-valuetext={need(zone) ? minutes(need(zone)) : words("off")}
            class={SLOTS.row()}
            data-dim={chosen() !== undefined && chosen() !== zone.id ? "" : undefined}
            data-watering-row={zone.id}
            style={{ "--watering-zones-row": i + 1 }}
            tabIndex={0}
            onClick={() => open(view() === zone.id ? null : zone.id)}
          >
            <span class={SLOTS.name()} dir="auto">
              {zone.name}
            </span>
            <span aria-hidden="true" class={SLOTS.lane()}>
              <svg>
                <g class={SLOTS.outline()}>
                  <g data-watering-pieces="" id={`${id}-${i}`}>
                    {untrack(() => pieceRects(zone.id))}
                  </g>
                </g>
                <svg>
                  <g class={SLOTS.fill()} style={{ transitionDelay: `${i * 34}ms` }}>
                    <use class={SLOTS.planned()} href={`#${id}-${i}`} />
                    <use class={SLOTS.done()} clip-path={`url(#${id}-done)`} href={`#${id}-${i}`} />
                  </g>
                </svg>
                <rect
                  class={SLOTS.grip()}
                  data-away={untrack(() => hasGrip(zone.id)) ? undefined : ""}
                  data-watering-grip=""
                  height="68%"
                  width="2.5"
                  x={untrack(() => endOf(zone.id))}
                  y="16%"
                />
              </svg>
            </span>
            <span class={SLOTS.value()}>
              <span aria-hidden="true">{words("off")}</span>
              <span>{need(zone) || words("off")}</span>
            </span>
          </div>
        ))}
        {first.pump ? (
          <div class={SLOTS.pump()}>
            <span class={SLOTS.pumpName()} dir="auto">
              {words("pump")}
              <small>{bar(pressure())}</small>
            </span>
            <span class={SLOTS.pressure()} data-bad={progress()?.state === "failed" ? "true" : undefined}>
              <svg aria-hidden="true">
                <defs>
                  <clipPath id={`${id}-past`}>
                    <rect data-until-lost="" data-watering-done="" height="200%" width={percent(until)} x="0" y="-50%" />
                  </clipPath>
                  <clipPath id={`${id}-lost`}>
                    <rect data-watering-lost="" height="200%" width={percent(first.now - until)} x={percent(until)} y="-50%" />
                  </clipPath>
                </defs>
                <rect
                  class={SLOTS.band()}
                  data-watering-band=""
                  height={percent((first.pump.low - first.pump.high) / 100)}
                  width="100%"
                  x="0"
                  y={percent(first.pump.high / 100)}
                />
                <line
                  class={SLOTS.limit()}
                  data-watering-line="goAt"
                  x1="0"
                  x2="100%"
                  y1={percent(first.pump.high / 100)}
                  y2={percent(first.pump.high / 100)}
                />
                <line
                  class={SLOTS.limit()}
                  data-watering-line="stopAt"
                  x1="0"
                  x2="100%"
                  y1={percent(first.pump.low / 100)}
                  y2={percent(first.pump.low / 100)}
                />
                <svg preserveAspectRatio="none" viewBox={`0 0 ${PRESSURE_VIEW.width} ${PRESSURE_VIEW.height}`}>
                  <defs>
                    <path class={SLOTS.curve()} d={first.pump.path} data-watering-curve="" id={`${id}-curve`} />
                  </defs>
                  <use class={SLOTS.coming()} href={`#${id}-curve`} />
                </svg>
                <g clip-path={`url(#${id}-past)`}>
                  <svg preserveAspectRatio="none" viewBox={`0 0 ${PRESSURE_VIEW.width} ${PRESSURE_VIEW.height}`}>
                    <use class={SLOTS.past()} href={`#${id}-curve`} />
                  </svg>
                </g>
                <g clip-path={`url(#${id}-lost)`}>
                  <svg preserveAspectRatio="none" viewBox={`0 0 ${PRESSURE_VIEW.width} ${PRESSURE_VIEW.height}`}>
                    <use class={SLOTS.lost()} href={`#${id}-curve`} />
                  </svg>
                </g>
              </svg>
              <span aria-hidden="true" class={SLOTS.rail()}>
                <span
                  class={SLOTS.dot()}
                  data-bad={progress()?.state === "failed" ? "true" : undefined}
                  data-watering-dot=""
                  style={{ transform: first.pump.dot }}
                />
              </span>
            </span>
            <span class={SLOTS.knobs()} data-watering-knobs="">
              {(["goAt", "stopAt"] as const).map((name) => (
                <span
                  role="slider"
                  aria-label={words(name)}
                  aria-valuemax={3.6}
                  aria-valuemin={1.2}
                  aria-valuenow={local.settings.pump?.[name]}
                  aria-valuetext={bar(local.settings.pump?.[name] ?? 0)}
                  aria-orientation="vertical"
                  class={SLOTS.knob()}
                  data-held={held()?.line === name ? "" : undefined}
                  data-watering-knob={name}
                  style={{ transform: knobTransform(first.pump!.knobs[name]) }}
                  tabIndex={0}
                >
                  {bar(local.settings.pump?.[name] ?? 0).split("\u00a0")[0]}
                </span>
              ))}
            </span>
          </div>
        ) : null}
        <div aria-hidden="true" class={SLOTS.axis()} style={room()}>
          <svg class={SLOTS.hours()}>
            <g data-watering-hours="">
              {first.marks.map(({ x, text }, i) => (
                <text text-anchor={i ? "middle" : "start"} x={x} y="50%">
                  {text}
                </text>
              ))}
            </g>
          </svg>
          <span class={SLOTS.rail()}>
            {" "}
            <span
              class={SLOTS.now()}
              data-bad={progress()?.state === "failed" ? "true" : undefined}
              data-watering-now=""
              style={{ transform: `translateX(${percent(first.now)})` }}
            >
              <span style={{ transform: `translateX(${percent(-first.now)})` }}>
                <span data-watering-clock="">{first.clock}</span>
              </span>
            </span>
          </span>
        </div>
      </div>

      <div class={SLOTS.actions()}>
        <button
          type="button"
          aria-busy={answer.asked() ? "true" : undefined}
          class={SLOTS.go()}
          data-state={answer.asked() ? "asked" : answer.isUnanswered() ? "unanswered" : undefined}
          disabled={!isRunning() && !total()}
          onClick={go}
        >
          <span aria-hidden="true" class={SLOTS.icons()} data-turned={isRunning() ? "" : undefined}>
            <Icon icon={Droplets} />
            <Icon icon={Square} />
          </span>
          <TextSwapRoot animation="status">{goText()}</TextSwapRoot>
        </button>
        <button
          type="button"
          aria-expanded={isOpen()}
          aria-label={isOpen() && local.plan ? words("garden") : words("settings")}
          class={SLOTS.gear()}
          onClick={() => open(untrack(isOpen) ? null : ALL)}
        >
          <span aria-hidden="true" class={SLOTS.icons()} data-turned={isOpen() && local.plan ? "" : undefined}>
            <Icon icon={SlidersHorizontal} />
            <Icon icon={MapIcon} />
          </span>
        </button>
      </div>
    </div>
  );
};

/** Minutes at a time: all of them, when nothing smaller is set. */
const portionOf = (zone: WateringZone | undefined): number => {
  const all = Math.max(1, zone?.minutes ?? 1);
  return zone?.portion && zone.portion < all ? zone.portion : all;
};

export { WateringZonesRoot };
export type { WateringZonesLabels, WateringZonesRootProps };
