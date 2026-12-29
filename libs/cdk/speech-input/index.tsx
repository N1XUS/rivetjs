// The behaviour runs from events and reads `window` and `document`, so it is in `.ts` files and not in a component module.
export {
  speechKeyDown,
  speechPress,
  speechPressStart,
  speechShortcutKeyDown,
  toggleSpeech,
} from "./events.ts";
export { holdSpeech } from "./hold.ts";
export { cancelSpeech, disposeSpeech, finishSpeech, retrySpeech, startSpeech } from "./recording.ts";
export { createSpeechState, isSpeechActive, isSpeechStopped, speechStatus, speechVoice } from "./state.ts";
export type {
  SpeechInputMode,
  SpeechInputStatus,
  SpeechStart,
  SpeechState,
  SpeechStateProps,
  SpeechTake,
} from "./types.ts";
