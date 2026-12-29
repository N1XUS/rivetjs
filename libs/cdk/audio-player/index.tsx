// The code is in `.ts` files: it runs from events and reads browser globals, which a component module may not do.
export { activeWordAt } from "./active-word.ts";
export type { TimedWord } from "./active-word.ts";
export { AudioPlayerContext } from "./context.ts";
export { followWords } from "./follow-words.ts";
export type { WordFollower } from "./follow-words.ts";
export { createAudioPlayer } from "./player.ts";
export { createScrubber } from "./scrub.ts";
export type { Scrubber, ScrubberOptions } from "./scrub.ts";
export { ARROW_SECONDS, timeAtPoint, timeForKey } from "./scrub-time.ts";
export { createTranscript } from "./transcript.ts";
export type { TranscriptController, TranscriptControllerOptions } from "./transcript.ts";
export type { AudioPlayer, AudioPlayerError, AudioPlayerOptions, AudioStatus } from "./types.ts";
