import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** Which ground is drawn, and where it stands. */
export interface GroundProps {
  /** Class that gives it a place, a colour and corners. */
  class: string;
  /** Follows its height on the page too, for a ground that no moving part holds. @default nothing */
  follow?: "y";
}

/**
 * Ground under a part of the layout that gets wider and narrower: a middle and two ends, so that its round corners are never squeezed
 * while it moves. At rest all three stand exactly on each other's edges.
 */
export const Ground = (props: GroundProps): JSX.Element => (
  <i aria-hidden="true" data-shell-box="ground" data-shell-follow={props.follow} class={props.class}>
    <i data-shell-follow="x width" data-shell-cut="2" />
    <i data-shell-follow="x width" />
    <i data-shell-follow="x width" />
  </i>
);
