// EnergyFlow: where the power of a home goes, at any moment of a day: from sun, battery and grid to the home and a car, in streams as wide
// as the power in them. Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - Behaviour and the drawing are `@rivetjs/cdk/energy-flow`; this file is markup and words.
// - The server draws the whole picture. The drift of the dots is CSS, it slows down and ends; no script runs before the first touch.
import { hourMarks, hourText, timeText } from "@rivetjs/cdk/day-axis";
import {
  attachEnergyFlow,
  ENERGY_DAY,
  ENERGY_STREAMS,
  energyAt,
  energyDay,
  energyDotPlace,
  energyFlows,
  energyGrid,
  energyLayout,
  energyRibbons,
  type EnergyFlowController,
  type EnergyFlows,
  type EnergyMoment,
  type EnergyPlace,
  type EnergyWords,
} from "@rivetjs/cdk/energy-flow";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { Icon } from "@rivetjs/kit/icon";
import { computed, onCleanup, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { BatteryMedium, Car, House, Sun, UtilityPole } from "lucide";

import { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = energyFlowVariants();
const HOUR = 3_600_000;
const ICONS = { sun: Sun, battery: BatteryMedium, grid: UtilityPole, home: House, car: Car } as const;

interface EnergyFlowLabels {
  sun: string;
  battery: string;
  grid: string;
  home: string;
  car: string;
  /** Power at a place: "2.4 kW". */
  power: (value: string) => string;
  /** The battery is full, the rest goes to the grid. */
  sells: string;
  fills: string;
  shares: string;
  sunOnly: string;
  batteryOnly: string;
  gridOnly: string;
  /** Before the sentence of a moment that is still to come. */
  expected: (text: string) => string;
  now: string;
  /** Name of the control that goes through the day. */
  day: string;
}

const LABELS: EnergyFlowLabels = {
  sun: "Sun",
  battery: "Battery",
  grid: "Grid",
  home: "Home",
  car: "Car",
  power: (value) => `${value} kW`,
  sells: "Battery full, the rest is sold",
  fills: "Sun runs the home and fills the battery",
  shares: "Sun and battery share the work",
  sunOnly: "The sun runs the home",
  batteryOnly: "The battery runs the home",
  gridOnly: "Power comes from the grid",
  expected: (text) => `Expected: ${text.charAt(0).toLowerCase()}${text.slice(1)}`,
  now: "Now",
  day: "Time of day",
};

interface EnergyFlowRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The day in the order of time, measured and expected, in kilowatts. A place no moment speaks about is not drawn. */
  moments: readonly EnergyMoment[];
  /** Milliseconds since 1970. What is later is expected. */
  now: number;
  /** Start of the day shown. @default the first moment */
  from?: number;
  /** End of it. @default the last moment */
  to?: number;
  /** Where the home is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** There is no grid. */
  isOffGrid?: boolean;
  /** Your own sentence for a moment. @default one of `labels` */
  describe?: (moment: EnergyMoment, flows: EnergyFlows) => string;
  /** The moment somebody looks at, `null` when it is now again. */
  onScrub?: (at: number | null) => void;
  /** Language of numbers and times. @default the nearest I18nProvider */
  locale?: string;
  labels?: Partial<EnergyFlowLabels>;
  class?: string;
}

/** Less than this is nothing, in kilowatts. */
const NOTHING = 0.05;
/** And less than this is not worth a word. */
const LITTLE = 0.15;

/** Digits are `1ch` wide, letters of "PM" about that, signs of Chinese and Japanese two. */
const widthOf = (text: string): number =>
  [...text].reduce(
    (sum, sign) => sum + (/\p{Nd}/u.test(sign) ? 1 : /[\u1100-\uffdc]/.test(sign) ? 1.6 : /[MW]/.test(sign) ? 1.4 : /\p{L}/u.test(sign) ? 1.1 : 0.47),
    0,
  );

const EnergyFlowRoot = (props: EnergyFlowRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "describe", "from", "isOffGrid", "labels", "locale", "moments", "now", "onScrub", "timeZone", "to"]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const words = <K extends keyof EnergyFlowLabels>(key: K): EnergyFlowLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const zone = (): string => local.timeZone ?? "UTC";
  const from = (): number => local.from ?? local.moments[0]?.at ?? local.now;
  const to = (): number => local.to ?? local.moments.at(-1)?.at ?? local.now + 1;

  const power = (value: number): string => {
    const size = Math.abs(value) < NOTHING ? 0 : Math.abs(value);
    return words("power")(cachedIntl(Intl.NumberFormat, locale(), { maximumFractionDigits: 1, minimumFractionDigits: size ? 1 : 0 }).format(size));
  };
  const sentence = (flows: EnergyFlows): string => {
    if (flows.sunGrid > LITTLE) return words("sells");
    if (flows.sunBattery > LITTLE) return words("fills");
    if (flows.sunHome > LITTLE && flows.batteryHome > LITTLE) return words("shares");
    if (flows.sunHome > LITTLE && flows.gridHome < LITTLE) return words("sunOnly");
    return flows.batteryHome > LITTLE ? words("batteryOnly") : words("gridOnly");
  };
  const wordsOf = (moment: EnergyMoment, flows: EnergyFlows, at: number): EnergyWords => {
    const text = local.describe?.(moment, flows) ?? sentence(flows);
    const grid = energyGrid(moment, flows);
    const amounts: Record<EnergyPlace, number> = { sun: moment.sun ?? 0, battery: moment.battery ?? 0, grid, home: moment.home, car: moment.car ?? 0 };
    const places = Object.keys(amounts) as EnergyPlace[];
    return {
      time: timeText(at, locale(), zone()),
      text: at > local.now + 60_000 ? words("expected")(text) : text,
      values: Object.fromEntries(places.map((place) => [place, power(amounts[place])])),
      store: moment.store === undefined ? undefined : cachedIntl(Intl.NumberFormat, locale(), { style: "percent" }).format(moment.store),
      idle: new Set(places.filter((place) => Math.abs(amounts[place]) < NOTHING)),
    };
  };

  let flow: EnergyFlowController | undefined;
  const attach = (): EnergyFlowController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (flow ??= attachEnergyFlow(element, {
        get moments() {
          return untrack(() => local.moments);
        },
        get from() {
          return untrack(from);
        },
        get to() {
          return untrack(to);
        },
        get now() {
          return untrack(() => local.now);
        },
        get isOffGrid() {
          return untrack(() => local.isOffGrid);
        },
        words: (moment, flows, at) => untrack(() => wordsOf(moment, flows, at)),
        onScrub: (at) => local.onScrub?.(at),
      }));
    });
  const frame = (): unknown[] => [local.moments, local.now, from(), to(), local.isOffGrid, locale(), zone(), local.labels, local.describe];
  let shown = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (next.some((value, i) => value !== shown[i])) attach()?.refresh();
      shown = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => flow?.destroy());

  const day = computed(() => energyDay(local.moments, from(), to()));
  const past = computed(() => day().part(from(), Math.min(local.now, to())));
  const future = computed(() => day().part(Math.max(local.now, from()), to()));
  const hours = (): { text: string; share: number }[] =>
    hourMarks(from(), to(), { timeZone: zone() }).map(({ at, share }) => {
      const text = hourText(at, locale(), zone());
      // The end of a day is 24 where hours are counted that far.
      return { text: share > 0.5 && /^0+$/.test(text) ? "24" : text, share };
    });
  // From here on the cdk writes: what the server and the first picture say.
  const first = untrack(() => {
    const layout = energyLayout(local.moments, local.isOffGrid);
    const moment = energyAt(local.moments, local.now);
    const flows = energyFlows(moment);
    const share = (local.now - from()) / (to() - from() || 1);
    return {
      layout,
      ribbons: energyRibbons(flows, layout),
      words: wordsOf(moment, flows, local.now),
      places: (Object.entries(layout.places) as [EnergyPlace, readonly [number, number]][]).map(([place, [x, y]]) => ({
        place,
        style: { left: `${(x / layout.width) * 100}%`, top: `${(y / layout.height) * 100}%` },
      })),
      dot: energyDotPlace(share, day().y(local.now)),
      longest: Math.max(...hourMarks(from(), to(), { timeZone: zone(), every: 1 }).map(({ at }) => widthOf(timeText(at, locale(), zone()))), 4.5).toFixed(2),
      steps: Math.round((to() - from()) / (HOUR / 2)),
      step: Math.round((local.now - from()) / (HOUR / 2)),
    };
  });
  return (
    <div {...rest} ref={root} class={composeSlotClassName(SLOTS.base, local.class)} data-energy-flow="" data-slot="energy-flow">
      <div class={SLOTS.picture()} style={{ aspectRatio: `${first.layout.width} / ${first.layout.height}` }}>
        <svg aria-hidden="true" class={SLOTS.streams()} viewBox={`0 0 ${first.layout.width} ${first.layout.height}`}>
          {ENERGY_STREAMS.map((name) => (
            <g class={SLOTS.stream()} data-energy-stream={name}>
              <path
                class={SLOTS.ribbon()}
                d={first.ribbons[name].path}
                stroke-width={first.ribbons[name].width}
                style={{ visibility: first.ribbons[name].width ? "visible" : "hidden" }}
              />
              <path
                class={SLOTS.dots()}
                d={first.ribbons[name].path}
                stroke-width={first.ribbons[name].dots}
                style={{ visibility: first.ribbons[name].dots ? "visible" : "hidden" }}
              />
            </g>
          ))}
        </svg>
        {first.places.map(({ place, style }) => (
          <div class={SLOTS.place()} data-energy-place={place} data-idle={first.words.idle.has(place) ? "" : undefined} style={style}>
            <span aria-hidden="true" class={SLOTS.icon()}>
              <Icon icon={ICONS[place]} />
            </span>
            <span class={SLOTS.value()} data-energy-value="">
              {first.words.values[place]}
            </span>
            <span class={SLOTS.name()} data-energy-name="">
              {place === "battery" && first.words.store ? <span class={SLOTS.hidden()}>{`${words(place)} `}</span> : words(place)}
              {place === "battery" && first.words.store ? (
                <span class={SLOTS.store()} data-energy-store="">
                  {first.words.store}
                </span>
              ) : null}
            </span>
          </div>
        ))}
      </div>
      <div class={SLOTS.head()}>
        <span>
          <span class={SLOTS.time()} data-energy-time="" style={{ "--energy-flow-time": first.longest }}>
            {first.words.time}
          </span>
        </span>
        <span class={SLOTS.text()} data-energy-text="" data-text={first.words.text}>
          {first.words.text}
        </span>
        <button type="button" class={SLOTS.now()} data-energy-now="" onClick={() => attach()?.goNow()}>
          {words("now")}
        </button>
      </div>
      <div class={SLOTS.day()} data-energy-day="" onPointerDown={(event) => attach()?.press(event)}>
        <svg aria-hidden="true" class={SLOTS.curve()} preserveAspectRatio="none" viewBox={`0 0 ${ENERGY_DAY.width} ${ENERGY_DAY.height}`}>
          <g>
            <path class={SLOTS.light()} d={past().sun} />
            <path class={SLOTS.use()} d={past().use} />
          </g>
          <g class={SLOTS.future()}>
            <path class={SLOTS.light()} d={future().sun} />
            <path class={SLOTS.use()} d={future().use} />
          </g>
        </svg>
        <span aria-hidden="true" class={SLOTS.rail()}>
          <span class={SLOTS.dot()} data-energy-dot="" style={{ transform: first.dot }} />
        </span>
        <input
          type="range"
          aria-label={words("day")}
          aria-valuetext={`${first.words.time}. ${first.words.text}`}
          class={SLOTS.input()}
          max={first.steps}
          min={0}
          step={1}
          value={first.step}
          onInput={() => attach()?.input()}
        />
      </div>
      <span aria-hidden="true" class={SLOTS.hours()}>
        {hours().map((hour) => (
          <span class={SLOTS.hour()} style={{ left: `${hour.share * 100}%`, "--energy-flow-shift": `${hour.share * -100}%` }}>
            {hour.text}
          </span>
        ))}
      </span>
    </div>
  );
};

export { EnergyFlowRoot };
export type { EnergyFlowLabels, EnergyFlowRootProps };
