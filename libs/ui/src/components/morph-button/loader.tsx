import { LOADER_CHECK, LOADER_REST } from "@rivetjs/cdk/morph-button";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import type { ButtonLook } from "./look.ts";
import type { MorphButtonRootProps } from "./root.tsx";

const SLOTS = morphButtonVariants();

/** What the shape hands to the parts of a loader. */
interface LoaderPartsProps {
  /** The live props of the root with the icon of the answer. */
  content: Pick<MorphButtonRootProps, "doneIcon">;
  /** What the button is made of. */
  look: ButtonLook;
}

/** The line that turns and becomes the check. With an icon of the app it only turns, and the icon takes its place. */
export const LoaderParts = (props: LoaderPartsProps): JSX.Element => {
  const { content, look } = props;
  const isCheck = look.first === "done" && !look.done;
  const doneState = isCheck ? "check" : undefined;
  const lineState = look.first === "pending" ? "spin" : doneState;
  return (
    <>
      <svg
        class={SLOTS.loader()}
        data-morph-loader={look.done === undefined ? "" : "wait"}
        data-loader-line={lineState}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.4"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        {isCheck ? <path d={LOADER_CHECK} /> : <path {...LOADER_REST} />}
      </svg>
      {look.done === "own" ? (
        <span class={SLOTS.done()} data-morph-done="" aria-hidden="true">
          {content.doneIcon as Content}
        </span>
      ) : null}
    </>
  );
};
