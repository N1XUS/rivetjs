import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

import type { RoverLabel } from "./labels.ts";
import { partOf } from "./plan-parts.ts";
import type { OwnProps, RoverRobot } from "./root-props.ts";

/** What the sentence is made from. All of it is tracked. */
interface SentenceSource {
  /** The robot that is looked at. */
  robot: () => RoverRobot | undefined;
  /** Whether nothing came back from it. */
  isUnanswered: () => boolean;
  /** One of the words: from the app, or ours. */
  label: RoverLabel;
  /** The language of numbers in it. */
  locale: () => string;
}

/** Writes what the robot that is looked at does now, in words. */
export function createSentence(props: OwnProps, source: SentenceSource): () => string {
  const { isUnanswered, label, locale, robot } = source;

  /** Minutes in words: "12 min". Never less than one. */
  const minutes = (value: number | undefined): string | undefined => {
    if (value === undefined) return undefined;
    const options = {
      style: "unit",
      unit: "minute",
      unitDisplay: "short",
      maximumFractionDigits: 0,
    } as const;
    return cachedIntl(Intl.NumberFormat, locale(), options).format(Math.max(1, Math.ceil(value)));
  };
  /** In front of the start: which rooms, or how to choose some. */
  const beforeStart = ({ left, order, place = "home" }: RoverRobot): string =>
    order.length ? label("chosen")(order.length, place, minutes(left)) : label("choose")(place);
  /** Why it cannot go on, and where. */
  const caught = (problem: string, part: string): string =>
    part ? label("caughtIn")(problem, part) : problem;

  return () => {
    const now = robot();
    if (!now) return "";
    if (isUnanswered()) return label("unanswered");
    const part = partOf(props.plan, now.part)?.name ?? "";
    switch (now.state) {
      case "run":
        return label("working")(part, minutes(now.left));
      case "pause":
        return label("waiting")(part);
      case "back":
        return label("back");
      case "caught":
        return caught(now.problem ?? label("caught"), part);
      case "done":
        return label("done")(minutes(now.result?.minutes), now.result?.area);
      default:
        return beforeStart(now);
    }
  };
}
