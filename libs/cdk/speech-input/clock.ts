import { voiceOf } from "./input.ts";
import type { SpeechState } from "./types.ts";

/** Level above which a sound counts as speech: about -42 dB. */
const SPEECH_LEVEL = 0.16;
/** Milliseconds of speech below which nothing was said: a click or a knock is shorter than a word. */
const WORD = 120;
/** Milliseconds between two readings of the level. */
const TICK = 100;
/** Longest time that one reading counts for. */
const LONGEST_TICK = 250;
/** Milliseconds before the end in which the seconds are counted down. */
const COUNTDOWN = 3000;
/** Pauses between words do not start the countdown. */
const PAUSE = 700;
const MAX_DURATION = 300_000;

/** Starts the clock of a recording. `onEnd` is called when it has to stop by itself. */
export function startClock(state: SpeechState, hasStream: boolean, onEnd: () => void): void {
  const { props, run } = state;
  // Without a level nobody can tell speech from silence: then everything counts as speech.
  const isDeaf = !props.voice && (!hasStream || typeof AudioContext !== "function");
  run.read = voiceOf(state);
  run.startedAt = run.tickedAt = performance.now();
  run.silentFor = 0;
  run.heardFor = isDeaf ? WORD : 0;
  run.timer = setInterval(() => {
    listen(state);
    if (showTime(state, isDeaf) <= 0) onEnd();
  }, TICK);
}

/** Whether the recording has at least a word in it. */
export const hasSpeech = ({ run }: SpeechState): boolean => run.heardFor >= WORD;

/** Reads the level once, and adds the time to speech or to silence. */
function listen({ run }: SpeechState): void {
  const now = performance.now();
  // A hidden tab ticks once a second: one reading must not count as a second of silence.
  const passed = Math.min(LONGEST_TICK, now - run.tickedAt);
  run.tickedAt = now;
  if ((run.read?.().level ?? 0) > SPEECH_LEVEL) {
    run.heardFor += passed;
    run.silentFor = 0;
  } else run.silentFor += passed;
}

/** Writes the seconds and the countdown. Returns how many milliseconds are left. */
function showTime({ countdown, props, run, seconds }: SpeechState, isDeaf: boolean): number {
  const elapsed = run.tickedAt - run.startedAt;
  seconds.set(Math.floor(elapsed / 1000));
  const untilLimit = (props.maxDuration ?? MAX_DURATION) - elapsed;
  const untilQuiet = props.silenceTimeout && !isDeaf ? props.silenceTimeout - run.silentFor : Infinity;
  const left = Math.min(untilLimit, untilQuiet);
  if (left <= 0) return left;
  const shown = run.silentFor >= PAUSE ? left : untilLimit;
  countdown.set(shown <= COUNTDOWN ? Math.ceil(shown / 1000) : 0);
  return left;
}
