import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { holdButtonVariants } from "../../../styles/src/components/hold-button/index.ts";
import type { HoldButtonVariants } from "../../../styles/src/components/hold-button/index.ts";

const SLOTS = holdButtonVariants();

/** What decides how the time is drawn. */
interface HoldButtonTimeProps {
  /** A ring around an icon, or a fill from the side. */
  variant?: HoldButtonVariants["variant"];
}

/** Shows how much of the time is over. The controller moves it and copies the labels onto the fill. */
export const HoldButtonTime = (props: HoldButtonTimeProps): JSX.Element => (
  <>
    {props.variant === "ring" ? (
      <>
        <span aria-hidden="true" class={SLOTS.ring()} data-hold-ring="first">
          <span class={SLOTS.arc()} />
        </span>
        <span aria-hidden="true" class={SLOTS.ring()} data-hold-ring="second">
          <span class={SLOTS.arc()} />
        </span>
      </>
    ) : (
      <span aria-hidden="true" class={SLOTS.fill()} data-hold-fill="" data-slot="hold-button-fill">
        <span class={SLOTS.fillContent()} data-hold-fill-content="" />
      </span>
    )}
  </>
);
