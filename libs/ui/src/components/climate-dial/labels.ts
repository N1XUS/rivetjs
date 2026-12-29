/** Every word of the thermostat, for another language or another tone. */
export interface ClimateDialLabels {
  /** The first line while the room is colder than asked. */
  heating: string;
  /** The first line while the room is warmer than asked. */
  cooling: string;
  /** The first line when the room is as warm as asked. */
  holding: string;
  /** In the dial, below the number: "Room 19.5°". */
  room: (degrees: string) => string;
  /** Under "Warming up" when nothing is known about the time. */
  goal: (degrees: string) => string;
  /** Under "Warming up": how long it still takes. */
  left: (minutes: number) => string;
  /** Under "Just right": what a person can do here. */
  hint: string;
  /** At rest: how long this temperature holds. */
  until: (degrees: string, time: string) => string;
  /** At rest, below `until`: what comes after it. */
  then: (degrees: string, name: string) => string;
  /** The first line when the thermostat did not answer. */
  unanswered: string;
  /** On the button that asks the thermostat again. */
  retry: string;
  /** Spoken name of the dial. By default the `label` of the whole. */
  dial?: string;
  /** Spoken name of the two buttons together. By default the `label` of the whole. */
  stepper?: string;
}

/** Minutes as people say them: "35 min", "2 h", "1 h 20 min". */
const durationText = (minutes: number): string => {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
};

/** Our English words, used where an app gives none. */
export const DEFAULT_LABELS: ClimateDialLabels = {
  heating: "Warming up",
  cooling: "Cooling down",
  holding: "Just right",
  room: (degrees) => `Room ${degrees}`,
  goal: (degrees) => `To ${degrees}`,
  left: (minutes) => `About ${durationText(minutes)}`,
  hint: "Turn to change",
  until: (degrees, time) => `${degrees} until ${time}`,
  then: (degrees, name) => `Then ${degrees}${name ? ` ${name}` : ""}`,
  unanswered: "No answer",
  retry: "Try again",
};
