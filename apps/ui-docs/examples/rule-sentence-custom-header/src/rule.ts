import type { RuleRun, RuleSlot, RulePart } from "@rivetjs/ui/rule-sentence";

/** The order of the words is yours: another language, another order. "and " is there only together with a condition. */
export const PARTS: readonly RulePart[] = [
  "When ",
  { slot: "when" },
  { slot: "condition", before: " and " },
  " then set ",
  { slot: "what" },
  " to ",
  { slot: "level" },
];

export const SLOTS: readonly RuleSlot[] = [
  {
    id: "when",
    label: "Trigger",
    value: "sunset",
    options: [
      { value: "sunset", text: "the sun sets" },
      { value: "seven", text: "it is 7:00 on weekdays" },
      { value: "door", text: "the front door opens" },
      { value: "cold", text: "it gets below 18°" },
    ],
  },
  {
    id: "condition",
    label: "Condition",
    value: null,
    addLabel: "Add a condition",
    noneText: "No condition",
    options: [
      { value: "home", text: "someone is home" },
      { value: "away", text: "nobody is home" },
      { value: "weekday", text: "it is a weekday" },
    ],
  },
  {
    id: "what",
    label: "Lamps",
    value: "living",
    options: [
      { value: "living", text: "the living room lamps" },
      { value: "hall", text: "the hall lamp" },
      { value: "all", text: "all lamps" },
    ],
  },
  { id: "level", label: "Brightness", value: "40", text: "40 %", options: ["10", "40", "70", "100"].map((value) => ({ value, text: `${value} %` })) },
];

export const NEXT: Record<string, string> = {
  sunset: "Next: today at 15:58",
  seven: "Next: tomorrow at 7:00",
  door: "Waits for the front door",
  cold: "Waits for 18°. It is 21° now",
};
export const LAMPS: Record<string, number> = { living: 2, hall: 1, all: 6 };

export const RUNS: readonly RuleRun[] = [
  { when: "Yesterday 15:57", text: "2 lamps to 40 %" },
  { when: "Tuesday 15:56", text: "2 lamps to 40 %" },
  { when: "Monday 15:56", text: "Floor lamp gave no answer", isFailed: true },
];
