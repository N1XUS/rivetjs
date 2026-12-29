import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";

const SLOTS = sidebarVariants();

/** One flat shape that glides from row to row; its round ends keep their shape while the middle is stretched. */
const Mark = (props: {
  /** Under the page one is on, or under the pointer. */ kind: "current" | "hover";
}): JSX.Element => (
  <i aria-hidden="true" data-shell-box={props.kind} class={SLOTS.mark()}>
    <i data-shell-follow="x y width" data-shell-cut="2" />
    <i data-shell-follow="x y width" />
    <i data-shell-follow="x y width" />
  </i>
);

/** The two shapes under the rows of a menu. Until the moving side has come, the rows themselves are grey instead. */
export const Marks = (): JSX.Element => (
  <>
    <Mark kind="current" />
    <Mark kind="hover" />
  </>
);
