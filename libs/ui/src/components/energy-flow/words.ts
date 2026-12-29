import { timeText } from "@rivetjs/cdk/day-axis";
import { energyGrid } from "@rivetjs/cdk/energy-flow";
import type { EnergyFlows, EnergyMoment, EnergyPlace, EnergyWords } from "@rivetjs/cdk/energy-flow";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import type { EnergyLabel } from "./labels.ts";
import type { OwnProps } from "./root-props.ts";

/** What the words are made from. All of it is tracked. */
interface WordSource {
  /** One of the words: from the app, or ours. */
  label: EnergyLabel;
  /** The language of numbers and times. */
  locale: () => string;
  /** The time zone of the home. */
  zone: () => string;
}

/** Writes everything that is said about a moment. */
type WordsOf = (moment: EnergyMoment, flows: EnergyFlows, at: number) => EnergyWords;

/** Less than this is nothing, in kilowatts. */
const NOTHING = 0.05;
/** And less than this is not worth a word. */
const LITTLE = 0.15;

/** What goes through each place, in kilowatts. */
export const amountsOf = (moment: EnergyMoment, flows: EnergyFlows): Record<EnergyPlace, number> => ({
  sun: moment.sun ?? 0,
  battery: moment.battery ?? 0,
  grid: energyGrid(moment, flows),
  home: moment.home,
  car: moment.car ?? 0,
});

/** Which of our sentences fits the streams. */
const sayingOf = (
  flows: EnergyFlows,
): "sells" | "fills" | "shares" | "sunOnly" | "batteryOnly" | "gridOnly" => {
  if (flows.sunGrid > LITTLE) return "sells";
  if (flows.sunBattery > LITTLE) return "fills";
  if (flows.sunHome > LITTLE && flows.batteryHome > LITTLE) return "shares";
  if (flows.sunHome > LITTLE && flows.gridHome < LITTLE) return "sunOnly";
  return flows.batteryHome > LITTLE ? "batteryOnly" : "gridOnly";
};

/** Writes the words of a picture in the language of the app. */
export function createWords(props: OwnProps, { label, locale, zone }: WordSource): WordsOf {
  /** Power in words, without its sign: "2.4 kW". */
  const power = (value: number): string => {
    const size = Math.abs(value) < NOTHING ? 0 : Math.abs(value);
    const digits = { maximumFractionDigits: 1, minimumFractionDigits: size ? 1 : 0 };
    return label("power")(cachedIntl(Intl.NumberFormat, locale(), digits).format(size));
  };
  /** How full the battery is: "80%". */
  const percent = (store: number): string =>
    cachedIntl(Intl.NumberFormat, locale(), { style: "percent" }).format(store);

  return (moment, flows, at) => {
    const text = props.describe?.(moment, flows) ?? label(sayingOf(flows));
    const amounts = amountsOf(moment, flows);
    const places = Object.keys(amounts) as EnergyPlace[];
    return {
      time: timeText(at, locale(), zone()),
      text: at > props.now + 60_000 ? label("expected")(text) : text,
      values: Object.fromEntries(places.map((place) => [place, power(amounts[place])])),
      store: moment.store === undefined ? undefined : percent(moment.store),
      idle: new Set(places.filter((place) => Math.abs(amounts[place]) < NOTHING)),
    };
  };
}
