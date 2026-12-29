/** Every word the component writes or speaks. Times and numbers come in as text, written for the language of the page. */
export interface WateringZonesLabels {
  /** At a zone that gets no water. */
  off: string;
  /** Name of the row that shows the pressure. */
  pump: string;
  /** Name of the handle on the upper line of the pump. */
  goAt: string;
  /** Name of the handle on the lower line of the pump. */
  stopAt: string;
  /** Name of the lane that sets the minutes of a zone. */
  minutes: (zone: string) => string;
  /** The setting that makes all zones longer or shorter. */
  season: string;
  /** The setting for the pause between two zones. */
  gap: string;
  /** That setting when there is no pause. */
  noGap: string;
  /** The setting for how long the pump rests. */
  rest: string;
  /** The setting for the minutes a zone gets at a time. */
  portion: string;
  /** That setting when a zone gets its water without a break. */
  allAtOnce: string;
  /** The setting for the break in which water sinks in. */
  soak: string;
  /** The button before the evening has begun. */
  start: string;
  /** The button while the water runs. */
  stop: string;
  /** The button after somebody stopped the evening. */
  goOn: string;
  /** The button after the pump has failed. */
  again: string;
  /** The button of an evening that is skipped. */
  anyway: string;
  /** Name of the button that opens the settings. */
  settings: string;
  /** Name of the same button while the settings are open and there is a map. */
  garden: string;
  /** Says that no zone gets water tonight. */
  allOff: string;
  /** Says when it begins and ends, and how often the pump rests. */
  tonight: (from: string, to: string, rests: number) => string;
  /** Says both lines of the pump while one is moved. */
  lines: (stopAt: string, goAt: string) => string;
  /** Says what the chosen zone gets, and in how many parts. */
  zone: (name: string, minutes: string, litres: string | undefined, parts: number) => string;
  /** Says that the chosen zone gets nothing. */
  zoneOff: (name: string) => string;
  /** Says which zone gets water now, and when everything is done. */
  watering: (name: string, left: string, end: string) => string;
  /** Says which zone comes after the pause. */
  pausing: (next: string) => string;
  /** Says which zone goes on once its water has sunk in. */
  soaking: (next: string) => string;
  /** Says that the pump waits for its pressure. */
  resting: (pressure: string, goAt: string) => string;
  /** The pressure is back, but the pump has to rest a little longer. */
  back: (left: string) => string;
  /** Says how far it came before somebody stopped it. */
  stopped: (after: string, left: string) => string;
  /** Says when it was done, and with how much water. */
  done: (at: string, litres: string | undefined) => string;
  /** Says that the pressure did not come back. */
  failed: (pressure: string, after: string) => string;
  /** Says that start or stop got no answer. */
  unanswered: string;
}

/** Reads one word by its name: that of the app, or ours. Tracked for this word alone. */
export type Words = <Name extends keyof WateringZonesLabels>(name: Name) => WateringZonesLabels[Name];

/** How often something happens, in words. */
const timesText = (count: number): string => {
  if (count === 1) return "once";
  return count === 2 ? "twice" : `${count} times`;
};

export const DEFAULT_LABELS: WateringZonesLabels = {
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
  tonight: (from, to, rests) => `${from} to ${to}${rests ? `, pump rests ${timesText(rests)}` : ""}`,
  lines: (stopAt, goAt) => `Stops at ${stopAt}, goes on at ${goAt}`,
  zone: (name, minutes, litres, parts) =>
    `${name}: ${minutes}${litres ? `, ${litres}` : ""}${parts > 1 ? `, in ${parts} parts` : ""}`,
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
