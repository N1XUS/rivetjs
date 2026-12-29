import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { RotateCcw } from "lucide";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import type { ButtonState } from "./button-state.ts";
import { amountText, wordOf } from "./labels.ts";
import { LoaderParts } from "./loader.tsx";
import { ProgressParts } from "./progress.tsx";
import type { MorphButtonRootProps } from "./root.tsx";

const SLOTS = morphButtonVariants();

/** What the root hands to the shape. */
interface MorphButtonShapeProps {
  /** The live props of the root with everything that is drawn. */
  content: Pick<
    MorphButtonRootProps,
    "card" | "doneIcon" | "formatProgress" | "icon" | "labels" | "progress" | "retryIcon" | "thumbnail"
  >;
  /** The status, and what the button is made of. */
  button: ButtonState;
}

/** The solid surface that grows and closes, with everything it shows on its way. */
export const MorphButtonShape = (props: MorphButtonShapeProps): JSX.Element => {
  const { content, button } = props;
  const { shared, look } = button;
  const { first, isBar, hasPhoto, retry } = look;
  const hasFirstWord = first !== "card" && !(first === "done" && isBar);
  /** Whether an icon comes in when it fails. */
  const hasRetryIcon = (): boolean => retry !== "none" && (isBar || !!retry || content.icon !== undefined);

  /** The longest amount, which the shape keeps room for. Empty: the sheet has the room for ours. */
  const longestAmount = (): string | undefined => {
    if (content.progress === undefined) return undefined;
    return content.formatProgress ? amountText(100, content.formatProgress) : "";
  };
  return (
    <div
      class={SLOTS.shape()}
      data-slot="morph-button-shape"
      data-morph-shape=""
      onClick={() => untrack(shared.status) === "failed" && shared.press()}
    >
      <span
        class={SLOTS.size()}
        data-size="pending"
        data-morph-size="pending"
        data-known={longestAmount()}
        aria-hidden="true"
      >
        {wordOf(content.labels, "pending")}
      </span>
      <span class={SLOTS.size()} data-size="failed" data-morph-size="failed" aria-hidden="true">
        {wordOf(content.labels, "failed")}
      </span>
      <span class={SLOTS.size()} data-size="done" data-morph-size="done" aria-hidden="true">
        {wordOf(content.labels, "done")}
      </span>
      <div class={SLOTS.words()} data-morph-words="" aria-hidden="true">
        <span class={SLOTS.word()} data-morph-word="">
          {hasFirstWord ? untrack(() => wordOf(content.labels, first)) : ""}
        </span>
      </div>
      {hasRetryIcon() ? (
        <span class={SLOTS.retry()} data-morph-retry="" aria-hidden="true">
          {retry ? (content.retryIcon as Content) : <Icon icon={RotateCcw} />}
        </span>
      ) : null}
      {isBar ? (
        <ProgressParts content={content} look={look} />
      ) : (
        <LoaderParts content={content} look={look} />
      )}
      <div
        class={SLOTS.card()}
        data-slot="morph-button-card"
        data-morph-card=""
        role="group"
        aria-label={wordOf(content.labels, "card")}
        tabIndex={-1}
      >
        {hasPhoto ? <span class={SLOTS.room()} data-morph-room="" aria-hidden="true" /> : null}
        {content.card?.(shared)}
      </div>
    </div>
  );
};
