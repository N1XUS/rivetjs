import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import { amountText, percentOf, wordOf } from "./labels.ts";
import type { ButtonLook } from "./look.ts";
import type { MorphButtonRootProps } from "./root.tsx";

const SLOTS = morphButtonVariants();

/** What the shape hands to the parts of a bar. */
interface ProgressPartsProps {
  /** The live props of the root that say how much is done and what goes along. */
  content: Pick<MorphButtonRootProps, "doneIcon" | "formatProgress" | "labels" | "progress" | "thumbnail">;
  /** What the button is made of. */
  look: ButtonLook;
}

/** The bar with its amount, the picture that goes along, and the disc that closes over all of it with the tick. */
export const ProgressParts = (props: ProgressPartsProps): JSX.Element => {
  const { content, look } = props;
  const { firstProgress, hasPhoto } = look;

  /** The amount in the words of the app. The browser reads out ours by itself. */
  const spokenAmount = (): string | undefined => {
    if (content.progress === undefined || !content.formatProgress) return undefined;
    return amountText(content.progress, content.formatProgress);
  };
  return (
    <>
      <span
        class={SLOTS.bar()}
        data-morph-bar=""
        data-unknown={firstProgress === undefined ? "" : undefined}
        role="progressbar"
        aria-label={wordOf(content.labels, "pending")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={content.progress === undefined ? undefined : Math.round(percentOf(content.progress))}
        aria-valuetext={spokenAmount()}
      >
        <span
          class={SLOTS.fill()}
          style={{ "--morph-button-progress": percentOf(firstProgress) / 100 }}
          data-morph-fill=""
        />
      </span>
      <span class={SLOTS.amount()} data-morph-amount="" dir="ltr" aria-hidden="true">
        {firstProgress === undefined ? "" : untrack(() => amountText(firstProgress, content.formatProgress))}
      </span>
      {hasPhoto ? (
        <span class={SLOTS.thumbnail()} data-slot="morph-button-thumbnail" data-morph-photo="">
          {typeof content.thumbnail === "string" ? (
            <img src={content.thumbnail} alt="" />
          ) : (
            (content.thumbnail as Content)
          )}
        </span>
      ) : null}
      <span class={SLOTS.disc()} data-morph-disc="">
        {look.done === undefined ? <Icon icon={Check} data-morph-check="" /> : (content.doneIcon as Content)}
      </span>
    </>
  );
};
