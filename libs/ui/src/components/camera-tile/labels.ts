/** The words of the component, to replace with those of your language. */
export interface CameraTileLabels {
  /** In the corner while the live picture is seen, and on the button that leads back to it. */
  live: string;
  /** In the corner while the live picture was asked for and is on its way. */
  goingLive: string;
  /** Under the right end of the track. */
  now: string;
  /** Names the track for assistive technology. */
  track: string;
  /** On the button of a camera that can be covered. */
  cover: string;
  /** On the button of a camera that is covered. */
  uncover: string;
  /** On the button and the lid until the camera says that it is covered. */
  covering: string;
  /** On the button until the camera says that it is open again. */
  uncovering: string;
  /** On the closed lid, with the time when that is known. */
  covered: (since: string | undefined) => string;
  /** On the button when the camera was asked to cover or uncover itself and did not answer. */
  coverUnanswered: string;
  /** On the button to talk, while nobody uses it. */
  talk: string;
  /** On the button to talk while the way to the camera is made. */
  connecting: string;
  /** On the button to talk while the camera takes the voice. */
  talking: string;
  /** On the button to talk after a press that was too short. */
  keepHolding: string;
  /** On the button to talk when no way to the camera was found. */
  talkFailed: string;
  /** In the corner of a camera that does not answer, with the time when that is known. */
  unanswered: (since: string | undefined) => string;
  /** On the button that asks the camera again. */
  retry: string;
  /** In the corner while the camera is asked again. */
  asking: string;
  /** In the corner after asking again did not help. */
  stillUnanswered: string;
}

export const DEFAULT_LABELS: CameraTileLabels = {
  live: "Live",
  goingLive: "Going live",
  now: "Now",
  track: "Look back",
  cover: "Cover",
  uncover: "Uncover",
  covering: "Covering",
  uncovering: "Uncovering",
  covered: (since) => (since ? `Covered since ${since}` : "Covered"),
  coverUnanswered: "No answer",
  talk: "Hold to talk",
  connecting: "Connecting",
  talking: "Talking",
  keepHolding: "Keep holding",
  talkFailed: "Could not connect",
  unanswered: (since) => (since ? `No answer since ${since}` : "No answer"),
  retry: "Try again",
  asking: "Asking again",
  stillUnanswered: "Still no answer",
};
