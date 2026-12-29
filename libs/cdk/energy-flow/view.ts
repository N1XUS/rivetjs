import { springValue } from "../gestures/index.tsx";
import { energyDay, energyDotPlace, type EnergyDay } from "./day.ts";
import { energyFlows } from "./flows.ts";
import type { Hours } from "./hours.ts";
import { energyLayout, type EnergyLayout } from "./layout.ts";
import { energyAt, energyMix, type EnergyMoment } from "./moments.ts";
import { paintStreams, paintWords } from "./paint.ts";
import type { EnergyParts } from "./parts.ts";
import type { EnergyFlowOptions } from "./types.ts";

/** What a picture is painted from. */
interface ViewSource {
  /** The element with everything in it. */
  root: HTMLElement;
  /** The data and the words of the app. */
  options: EnergyFlowOptions;
  /** The day shown, in hours. */
  hours: Hours;
  /** The elements there are now. */
  parts: () => EnergyParts;
  /** The moment that is seen, in hours. */
  time: () => number;
}

/** Everything that is painted, at the moment that is seen. */
interface EnergyView {
  /** Paints the moment that is seen, and tells the app. */
  paint(): void;
  /** From here on the app hears of other moments. The first picture is the one of the page. */
  open(): void;
  /** Reads new data. `blend` lets it come in. */
  read(): void;
  /** Goes over from what was painted last to the new data. */
  blend(): void;
  /** Whether another moment than now was painted last. */
  isAway(): boolean;
  /** Whether a moment is what `onScrub` said last. An app that keeps it sends it back while the time still runs. */
  isTold(at: number | null): boolean;
  /** Stops new data where it is. */
  stop(): void;
}

/** Paints a picture, and mixes old and new data while they change. */
export function createView({ hours, options, parts, root, time }: ViewSource): EnergyView {
  let layout: EnergyLayout;
  let day: EnergyDay;
  /** What was painted last, and what was seen when new data came. */
  let [current, old]: (EnergyMoment | undefined)[] = [];
  /** What `onScrub` said last. */
  let told: number | null | undefined;
  let isAway = options.at !== null && options.at !== undefined;
  let isOpen = false;

  /** Tells the app about another moment, or that it is now again. */
  const tell = (at: number, away: boolean): void => {
    const isNews = isOpen && (away || isAway);
    isAway = away;
    if (!isNews || !options.onScrub) return;
    told = away ? at : null;
    options.onScrub(told);
  };
  /** Paints the moment that is seen. */
  const paint = (): void => {
    const at = hours.toTime(time());
    const moment = energyAt(options.moments, at);
    current = old ? energyMix(old, moment, fresh.get()) : moment;
    const flows = energyFlows(current);
    const { dot } = parts();
    paintStreams(parts(), flows, layout);
    const words = options.words(current, flows, at);
    paintWords(parts(), words);
    const share = (at - options.from) / (options.to - options.from || 1);
    if (dot) dot.style.transform = energyDotPlace(share, day.y(at));
    const away = Math.abs(time() - hours.now()) > 0.02;
    root.toggleAttribute("data-away", away);
    options.onView?.({ at, isNow: !away, moment: current, flows, words });
    tell(at, away);
  };
  /** How much of the new data is seen, 0 to 1. */
  const fresh = springValue(1, { precision: 0.01, draw: paint });

  return {
    paint,
    open() {
      isOpen = true;
    },
    read() {
      old = current;
      layout = energyLayout(options.moments, options.isOffGrid);
      day = energyDay(options.moments, options.from, options.to);
    },
    blend() {
      fresh.set(0);
      fresh.to(1, { stiffness: 320, damping: 36, velocity: 0, onRest: () => (old = undefined) });
    },
    isAway: () => isAway,
    isTold: (at) => at === told,
    stop: () => fresh.stop(),
  } satisfies EnergyView;
}
