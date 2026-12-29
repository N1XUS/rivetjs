import type { RulePiece } from "@rivetjs/cdk/rule-sentence";
import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Plus } from "lucide";

import { ruleSentenceVariants } from "../../../styles/src/components/rule-sentence/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useRule } from "./context.ts";
import type { RuleSentenceState } from "./context.ts";
import { RuleSentenceOptions } from "./options.tsx";
import { RuleSentenceRuns } from "./runs.tsx";

const SLOTS = ruleSentenceVariants();

/** Props of `RuleSentence.Sentence`, the words and what opens below them. */
export interface RuleSentenceSentenceProps extends ElementProps<"div"> {
  /** Below the words, in one place: what is there at rest, and what an open slot shows. @default Runs and Options */
  children?: PartChildren<RuleSentenceState>;
}

/** The words and the slots, in the order of `parts`. They are ours: they move around each other. */
export const RuleSentenceSentence = (props: RuleSentenceSentenceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { pieces, rule } = useRule("RuleSentence.Sentence");
  return (
    <div {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.stage, local.class)} data-rule-stage="">
      <p class={SLOTS.text()} data-rule-text="" dir="auto">
        <span class={SLOTS.whole()}>{rule.sentence()}</span>
        <For each={pieces()} by={(piece) => piece.key}>
          {(piece) => (
            <span>
              {piece().isClose ? "" : " "}
              {piece().slot === undefined ? (
                <span aria-hidden="true" class={SLOTS.word()} data-rule-word={piece().key}>
                  {piece().text}
                </span>
              ) : (
                <SlotButton piece={piece()} />
              )}
            </span>
          )}
        </For>
      </p>
      <div class={SLOTS.place()} data-rule-place="">
        {local.children === undefined ? (
          <>
            <RuleSentenceRuns />
            <RuleSentenceOptions />
          </>
        ) : (
          renderChildren(local.children, rule)
        )}
      </div>
      <div aria-hidden="true" class={SLOTS.layer()} data-rule-layer="" />
    </div>
  );
};

/** What a slot in the sentence is drawn from. */
interface SlotButtonProps {
  /** The slot as a piece of the sentence. Live: it gets other words. */
  piece: RulePiece;
}

/** A colored word that opens its picker, or a plus when the slot is empty. */
const SlotButton = (props: SlotButtonProps): JSX.Element => {
  const { listId, press, rule, shownSlot, slotOf } = useRule("RuleSentence.Sentence");
  /** The slot as the app gave it. */
  const slot = () => slotOf(props.piece.slot!);
  /** Whether its picker is on the page. */
  const isOpen = (): boolean => shownSlot() === props.piece.slot;
  /** What a screen reader says: what it is about and what is set, or how to set it. */
  const name = (): string | undefined => {
    const { text } = props.piece;
    return text === null ? (slot()?.addLabel ?? slot()?.label) : `${slot()?.label}: ${text}`;
  };
  return (
    <button
      type="button"
      aria-busy={rule.asked()?.slot === props.piece.slot ? "true" : undefined}
      aria-controls={isOpen() ? listId : undefined}
      aria-expanded={isOpen()}
      aria-haspopup={slot()?.options ? "listbox" : undefined}
      aria-label={name()}
      class={SLOTS.slot()}
      data-empty={props.piece.text === null ? "" : undefined}
      data-rule-slot={props.piece.slot}
      data-rule-word={props.piece.key}
      dir="auto"
      onClick={() => press(untrack(() => props.piece.slot!))}
    >
      <span aria-hidden="true" class={SLOTS.plate()} data-rule-plate="" />
      {props.piece.text === null ? (
        <Icon icon={Plus} />
      ) : (
        <span class={SLOTS.value()} data-rule-value="">
          {props.piece.text}
        </span>
      )}
    </button>
  );
};
