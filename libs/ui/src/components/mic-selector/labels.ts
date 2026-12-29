/** The words of the selector. Each one that is missing stays English. */
export interface MicSelectorLabels {
  /** Name of the control and of the list. */
  microphone: string;
  /** Name of the row that leaves the choice to the system. */
  systemDefault: string;
  /** Name of the round button while the microphone is on. */
  mute: string;
  /** Name of the same button while it is muted, and of the button in the advice. */
  unmute: string;
  /** Visible name of the level row. */
  input: string;
  /** Name of the level for a screen reader. */
  inputLevel: string;
  /** In place of `input` while the sound is cut off. */
  tooLoud: string;
  /** The level for a screen reader, 0 to 100. */
  level: (percent: number) => string;
  /** Under a microphone that is part of the computer. */
  builtIn: string;
  /** Under a microphone that belongs to headphones. */
  headset: string;
  /** Under every other kind of microphone. */
  external: string;
  /** Under the device in the list. */
  disconnected: string;
  /** Added to the name of the trigger while the picked device is unplugged. */
  disconnectedState: string;
  /** On the button that asks the browser for the first time. */
  allow: string;
  /** On the button that asks the browser again. */
  tryAgain: string;
  /** Added to the name of the `"icon"` variant while muted. */
  mutedState: string;
  /** Advice before anybody was asked for the microphone. */
  prompt: string;
  /** Advice while the question of the browser is open. */
  requesting: string;
  /** Advice while the microphone is muted. */
  muted: string;
  /** Advice after the visitor or the system said no. */
  denied: string;
  /** Advice when there is no microphone at all. */
  empty: string;
  /** Advice when the microphone does not start. */
  unavailable: string;
  /** Advice when the browser or the page cannot record. */
  unsupported: string;
  /** The picked device is unplugged; gets its name. */
  notConnected: (name: string) => string;
}

export const DEFAULT_LABELS: MicSelectorLabels = {
  microphone: "Microphone",
  systemDefault: "System default",
  mute: "Mute microphone",
  unmute: "Unmute microphone",
  input: "Input",
  inputLevel: "Input level",
  tooLoud: "Too loud",
  level: (percent) => `${percent}%`,
  builtIn: "Built in",
  headset: "Headset",
  external: "External",
  disconnected: "Disconnected",
  disconnectedState: "disconnected",
  allow: "Allow microphone",
  tryAgain: "Try again",
  mutedState: "muted",
  prompt: "Allow the microphone to see your devices and check the level.",
  requesting: "Your browser is asking. Choose Allow to go on.",
  muted: "You are muted. Unmute to check the level.",
  denied: "Microphone access is off. Allow it in the site settings next to the address, then try again.",
  empty: "No microphone found. Connect one and it shows up here.",
  unavailable: "The microphone does not start. Another app may be using it.",
  unsupported: "This page cannot use a microphone. Open it over HTTPS or in another browser.",
  notConnected: (name) => `${name} is not connected. Connect it again or pick another microphone.`,
};
