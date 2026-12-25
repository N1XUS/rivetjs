// RoverMap: robots that clean a home or mow its garden, on one map. Rooms are pressed in the order they are wanted; the robot, its track and
// its state come from the app. Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - The map is `attachHomeMap` of `@rivetjs/cdk/home-plan`, the robots are `createRoverScene` of `@rivetjs/cdk/rover-map`. This file is markup
//   and words.
// - A robot answers late or not at all: callbacks may return a promise.
import { reducesMotion, tick } from "@rivetjs/cdk/gestures";
import { attachHomeMap, homeMapShape, type HomeMapController, type HomeMapPlace, type HomePlanShape } from "@rivetjs/cdk/home-plan";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { createRoverScene, ROVER_SIZE, ROVER_WIDTH, type RoverPoint, type RoverState } from "@rivetjs/cdk/rover-map";
import { Icon } from "@rivetjs/kit/icon";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Pause, Play } from "lucide";

import { roverMapVariants } from "../../../styles/src/components/rover-map/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { HOME_MAP, HomeMap, homeMapColors, homeMapStyle, type HomeMapColors, type HomeMapPen } from "../home-plan/home-map.tsx";
import { SegmentItem, SegmentRoot } from "../segment/index.ts";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = roverMapVariants();

/** One robot, as the app knows it now. */
interface RoverRobot extends Omit<RoverState, "isCaught"> {
  name: string;
  /**
   * - `idle`: at its dock, rooms can be chosen. - `run`: it works. - `pause`: somebody stopped it. - `caught`: it cannot go on by itself.
   * - `back`: on its way to the dock. - `done`: everything is done.
   */
  state: "idle" | "run" | "pause" | "caught" | "back" | "done";
  /** Rooms or zones it was asked to do, in their order. */
  order: readonly string[];
  /** What it can do at all. @default all rooms, or all zones but beds */
  parts?: readonly string[];
  /** The room or the zone it is in. */
  part?: string;
  /** Minutes it still needs. Before it starts: minutes it will need. */
  left?: number;
  /** What it did, once it is done. */
  result?: { area?: number; minutes: number };
  /** Why it is caught: "Caught on a cable". */
  problem?: string;
}

interface RoverMapLabels {
  robots: string;
  /** In front of the start. `place` is `"garden"` for a mower. */
  choose: (place: HomeMapPlace) => string;
  chosen: (count: number, place: HomeMapPlace, minutes: string | undefined) => string;
  working: (part: string, left: string | undefined) => string;
  waiting: (part: string) => string;
  /** Used without a `problem` of the robot. */
  caught: string;
  /** Where it is caught. */
  caughtIn: (problem: string, part: string) => string;
  back: string;
  done: (minutes: string | undefined, area: number | undefined) => string;
  unanswered: string;
  start: string;
  pause: string;
  goOn: string;
  dock: string;
  /** Name of a room that was chosen, for a screen reader. */
  nth: (part: string, n: number) => string;
}

const LABELS: RoverMapLabels = {
  robots: "Robot",
  choose: (place) => (place === "garden" ? "Tap the lawns to mow" : "Tap the rooms to clean"),
  chosen: (count, place, minutes) =>
    `${count} ${place === "garden" ? (count === 1 ? "lawn" : "lawns") : count === 1 ? "room" : "rooms"}${minutes ? `, about ${minutes}` : ""}`,
  working: (part, left) => `${part}${left ? `, ${left} left` : ""}`,
  waiting: (part) => (part ? `Waits: ${part}` : "Waits"),
  caught: "Caught",
  caughtIn: (problem, part) => `${problem}: ${part}`,
  back: "On its way back",
  done: (minutes, area) => ["Done", [area === undefined ? "" : `${area} m²`, minutes].filter(Boolean).join(" in ")].filter(Boolean).join(": "),
  unanswered: "The robot did not answer",
  start: "Start",
  pause: "Pause",
  goOn: "Go on",
  dock: "Back to dock",
  nth: (part, n) => `${part}, number ${n}`,
};

interface RoverMapRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onPause"> {
  /** Read once. A `garden` in it is for robots with `place: "garden"`. */
  plan: HomePlanShape;
  robots: readonly RoverRobot[];
  /** The robot that is looked at, by its id. Left out, the component keeps it. */
  robot?: string;
  /** @default the first one */
  defaultRobot?: string;
  onRobotChange?: (robot: string) => void;
  /** Rooms were chosen or taken back. */
  onOrderChange?: (robot: string, order: readonly string[]) => void;
  /** Start, or go on after a pause. While a returned promise is open the button is pale; if it fails, the robot did not answer. */
  onStart?: (robot: string) => unknown;
  onPause?: (robot: string) => unknown;
  onDock?: (robot: string) => unknown;
  colors?: HomeMapColors;
  /** @default the nearest I18nProvider */
  locale?: string;
  labels?: Partial<RoverMapLabels>;
  class?: string;
}

/** A shake of the head: it does not take rooms while it drives. */
const shake = (element: Element | null): void => {
  if (!element || reducesMotion()) return;
  element.animate(
    [0, -4, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` })),
    { duration: 300 },
  );
};

const RoverMapRoot = (props: RoverMapRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "colors",
    "defaultRobot",
    "labels",
    "locale",
    "onDock",
    "onOrderChange",
    "onPause",
    "onRobotChange",
    "onStart",
    "plan",
    "robot",
    "robots",
    "style",
  ]);
  const near = useLocale().locale;
  const stage = createRef<HTMLDivElement>();
  const words = <K extends keyof RoverMapLabels>(key: K): RoverMapLabels[K] => local.labels?.[key] ?? LABELS[key];

  const own = signal<string | undefined>(untrack(() => local.defaultRobot));
  const robot = computed(() => {
    const id = local.robot ?? own();
    return local.robots.find((one) => one.id === id) ?? local.robots[0];
  });
  const place = (): HomeMapPlace => robot()?.place ?? "home";
  const state = (): RoverRobot["state"] => robot()?.state ?? "idle";
  const isFree = (): boolean => state() === "idle" || state() === "done";
  const order = (): readonly string[] => robot()?.order ?? [];
  const parts = (one: RoverRobot | undefined): readonly string[] =>
    one?.parts ?? (one?.place === "garden" ? (local.plan.garden?.zones ?? []).filter(({ kind }) => kind !== "bed") : local.plan.rooms).map(({ id }) => id);
  const nameOf = (id: string | undefined): string => [...local.plan.rooms, ...(local.plan.garden?.zones ?? [])].find((one) => one.id === id)?.name ?? "";
  const answer = createAnswer<"start" | "pause" | "dock">();
  const minutes = (value: number | undefined): string | undefined =>
    value === undefined
      ? undefined
      : cachedIntl(Intl.NumberFormat, local.locale ?? near, { style: "unit", unit: "minute", unitDisplay: "short", maximumFractionDigits: 0 }).format(
          Math.max(1, Math.ceil(value)),
        );

  const sentence = (): string => {
    const now = robot();
    if (!now) return "";
    if (answer.isUnanswered()) return words("unanswered");
    const part = nameOf(now.part);
    if (now.state === "run") return words("working")(part, minutes(now.left));
    if (now.state === "pause") return words("waiting")(part);
    if (now.state === "back") return words("back");
    if (now.state === "caught") {
      const problem = now.problem ?? words("caught");
      return part ? words("caughtIn")(problem, part) : problem;
    }
    if (now.state === "done") return words("done")(minutes(now.result?.minutes), now.result?.area);
    return now.order.length ? words("chosen")(now.order.length, place(), minutes(now.left)) : words("choose")(place());
  };
  const isBad = (): boolean => answer.isUnanswered() || state() === "caught";
  const news = (): string => (isBad() || state() === "done" ? sentence() : "");
  const isRunning = (): boolean => state() === "run";

  const choose = (id: string): void =>
    untrack(() => {
      const now = robot();
      if (!now || !parts(now).includes(id)) return;
      if (!isFree()) return shake(stage()?.querySelector(`[data-home-map-part="${id}"]`)?.firstElementChild ?? null);
      tick(8);
      answer.clear();
      // After it is done the next choice begins from nothing.
      const before = now.state === "done" ? [] : now.order;
      local.onOrderChange?.(now.id, before.includes(id) ? before.filter((one) => one !== id) : [...before, id]);
    });
  const go = (): void => {
    const now = untrack(robot);
    if (!now) return;
    tick(10);
    if (now.state === "run") answer.wait("pause", local.onPause?.(now.id));
    else answer.wait("start", local.onStart?.(now.id));
  };
  const look = (id: string): void => {
    answer.clear();
    own.set(id);
    local.onRobotChange?.(id);
  };

  /* Map */
  const places = untrack(() => [...new Set(local.robots.map((one) => one.place ?? "home"))]);
  const aspect = untrack(() => homeMapShape(local.plan, places.length ? places : ["home"]));
  const first = untrack(place);
  let map: HomeMapController | undefined;
  /** Same object for the same report: the scene goes by that. */
  const seen = new WeakMap<RoverRobot, RoverState>();
  const reportOf = (one: RoverRobot): RoverState => {
    let report = seen.get(one);
    if (!report) seen.set(one, (report = { ...one, isCaught: one.state === "caught" }));
    return report;
  };
  let shown = untrack(() => local.robots);
  clientEffect(
    () => {
      const element = stage();
      const { robots } = local;
      void place();
      if (!element) return;
      untrack(() => {
        if (!map) {
          const scene = createRoverScene(local.plan, () => shown.map(reportOf));
          map = attachHomeMap(element, {
            plan: local.plan,
            get place() {
              return untrack(place);
            },
            step: (delta) => scene.step(delta),
            under: (context, look) => scene.under(context, look),
            over: (context, look) => scene.over(context, look),
            onPress: choose,
          });
        }
        shown = robots;
        map.update();
      });
    },
    { when: "visible" },
  );
  onCleanup(() => map?.destroy());

  /* The first picture */
  const line = (track: readonly RoverPoint[], isWide: boolean): string =>
    track
      .map(([x, y, isWorking], i) => (i && !!isWorking === isWide ? `M${track[i - 1]!.slice(0, 2).join(" ")}L${+x.toFixed(1)} ${+y.toFixed(1)}` : ""))
      .join("");
  const under = ({ flat }: HomeMapPen) =>
    untrack(() =>
      local.robots
        .filter((one) => one.place !== "garden" || first === "garden")
        .map((one) => (
          <g transform={flat()}>
            {one.order.map((id) => {
              const box = [...local.plan.rooms, ...(local.plan.garden?.zones ?? [])].find((part) => part.id === id)?.box;
              if (!box) return null;
              const [a, b, c, d] = box;
              return (
                <rect class={SLOTS.pick()} data-place={one.place ?? "home"} height={d - b} rx={one.place === "garden" ? 10 : 0} width={c - a} x={a} y={b} />
              );
            })}
            {one.track?.length ? (
              <>
                <path class={SLOTS.track()} d={line(one.track, true)} data-place={one.place ?? "home"} stroke-width={ROVER_WIDTH} />
                <path class={SLOTS.track()} d={line(one.track, false)} data-place={one.place ?? "home"} stroke-width="3" />
              </>
            ) : null}
            <rect class={SLOTS.dock()} height="5" rx="2.5" width="24" x={one.dock[0] - 12} y={one.dock[1] + 9} />
          </g>
        )),
    );
  const over = ({ flat, scale }: HomeMapPen) =>
    untrack(() =>
      local.robots
        .filter((one) => one.place !== "garden" || first === "garden")
        .map((one) => {
          const [x, y] = one.at ?? one.dock;
          const size = +Math.max(ROVER_SIZE, 7.5 / scale(360)).toFixed(1);
          const high = +(size * 0.36).toFixed(1);
          const [a, b] = one.track?.at(-2) ?? [x, y + 1];
          const turn = Math.atan2(y - b, x - a);
          return (
            <g class={SLOTS.robot()} data-caught={one.state === "caught" ? "" : undefined}>
              <circle class={SLOTS.shade()} cx={x + 3} cy={y + 3} r={+(size * 1.12).toFixed(1)} transform={flat()} />
              {[1, high / 2].map((z) => (
                <circle class={SLOTS.rim()} cx={x} cy={y} r={size} transform={flat(z)} />
              ))}
              <circle class={SLOTS.body()} cx={x} cy={y} r={size} transform={flat(high)} />
              <circle
                class={SLOTS.eye()}
                cx={+(x + Math.cos(turn) * size * 0.6).toFixed(1)}
                cy={+(y + Math.sin(turn) * size * 0.6).toFixed(1)}
                r={+(size * 0.17).toFixed(1)}
                transform={flat(high)}
              />
            </g>
          );
        }),
    );
  /** Every part some robot can do, with the place it belongs to. */
  const spots = untrack(() =>
    places.flatMap((at) => {
      const ids = new Set(local.robots.filter((one) => (one.place ?? "home") === at).flatMap(parts));
      return (at === "home" ? local.plan.rooms : (local.plan.garden?.zones ?? [])).filter(({ id }) => ids.has(id)).map((part) => ({ part, at }));
    }),
  );
  const canPick = (id: string): boolean => parts(robot()).includes(id);

  return (
    <div
      role="group"
      {...rest}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="rover-map"
      data-state={state()}
      style={{ ...(typeof local.style === "object" ? (local.style as object) : {}), ...homeMapColors(local.colors) }}
    >
      {local.robots.length > 1 ? (
        <SegmentRoot aria-label={words("robots")} class={SLOTS.robots()} selectedKey={robot()?.id ?? null} onSelectionChange={(key) => look(String(key))}>
          {untrack(() => local.robots).map((one) => (
            <SegmentItem id={one.id}>{one.name}</SegmentItem>
          ))}
        </SegmentRoot>
      ) : null}
      <div ref={stage} class={`${HOME_MAP.root} ${SLOTS.map()}`} style={{ aspectRatio: aspect }}>
        <HomeMap aspect={aspect} colors={untrack(() => local.colors)} over={over} place={first} plan={untrack(() => local.plan)} under={under}>
          {spots.map(({ part, at }) => (
            <button
              type="button"
              aria-disabled={isFree() ? undefined : "true"}
              aria-label={order().includes(part.id) && canPick(part.id) ? words("nth")(part.name, order().indexOf(part.id) + 1) : part.name}
              aria-pressed={canPick(part.id) && order().includes(part.id)}
              class={HOME_MAP.part}
              data-away={canPick(part.id) ? undefined : ""}
              data-home-map-part={part.id}
              style={homeMapStyle(local.plan, at, aspect, part.box)}
              onClick={() => choose(part.id)}
            >
              <span class={`${HOME_MAP.partName} ${SLOTS.name()}`}>
                {part.name}
                <span class={SLOTS.number()}>
                  <span>{order().indexOf(part.id) + 1 || "\u00a0"}</span>
                </span>
              </span>
            </button>
          ))}
        </HomeMap>
      </div>
      <div class={SLOTS.line()} data-bad={isBad() ? "true" : undefined}>
        <TextSwapRoot animation="status" dir="auto">
          {sentence()}
        </TextSwapRoot>
      </div>
      <span class={SLOTS.live()} role="status">
        {news()}
      </span>
      <div class={SLOTS.actions()}>
        <button
          type="button"
          aria-busy={answer.asked() && answer.asked() !== "dock" ? "true" : undefined}
          class={SLOTS.go()}
          data-state={answer.asked() && answer.asked() !== "dock" ? "asked" : answer.isUnanswered() ? "unanswered" : undefined}
          disabled={state() === "back" || (isFree() && !order().length)}
          onClick={go}
        >
          <span aria-hidden="true" class={SLOTS.icons()} data-turned={isRunning() ? "" : undefined}>
            <Icon icon={Play} />
            <Icon icon={Pause} />
          </span>
          <TextSwapRoot animation="status">{words(isRunning() ? "pause" : isFree() || state() === "back" ? "start" : "goOn")}</TextSwapRoot>
        </button>
        <button
          type="button"
          aria-busy={answer.asked() === "dock" ? "true" : undefined}
          class={SLOTS.home()}
          data-state={answer.asked() === "dock" ? "asked" : undefined}
          disabled={isFree() || state() === "back"}
          onClick={() => {
            const now = untrack(robot);
            if (!now) return;
            tick(8);
            answer.wait("dock", local.onDock?.(now.id));
          }}
        >
          {words("dock")}
        </button>
      </div>
    </div>
  );
};

export { RoverMapRoot };
export type { RoverMapLabels, RoverMapRootProps, RoverRobot };
