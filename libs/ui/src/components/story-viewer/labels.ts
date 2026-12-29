/** The words of the viewer, to replace with those of your language. */
export interface StoryViewerLabels {
  /** Name of a face and of the open viewer for screen readers. @default "Mia's story" */
  story: (name: string) => string;
  /** Names the button that stops the clock. @default "Pause" */
  pause: string;
  /** Names the same button while the clock stands. @default "Go on" */
  play: string;
  /** Names the button that closes the viewer. @default "Close" */
  close: string;
}

export const DEFAULT_LABELS: StoryViewerLabels = {
  story: (name) => `${name}'s story`,
  pause: "Pause",
  play: "Go on",
  close: "Close",
};
