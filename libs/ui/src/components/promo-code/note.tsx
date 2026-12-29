import type { PromoNoteKind } from "@rivetjs/cdk/promo-code";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { promoCodeVariants } from "../../../styles/src/components/promo-code/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { usePromoContext } from "./context.ts";

const SLOTS = promoCodeVariants();

/** What a function child of `Note` can read. */
export interface PromoNoteState {
  /** Why the code does not work, `null` while there is nothing to say. */
  kind: () => PromoNoteKind | null;
  /** The words of your answer, or those of `labels`. */
  reason: () => string;
  /** The reason as we draw it, letter by letter. */
  defaultChildren: () => Content;
}

/** Props of the line under the field. */
export interface PromoCodeNoteProps extends Omit<ElementProps<"p">, "id"> {
  /** Words of yours, or something beside the reason, such as a link to the terms. @default the reason */
  children?: Content | ((note: PromoNoteState) => Content);
}

/** Why a code does not work. It describes the field from anywhere in the root, and always keeps its line. */
export const PromoCodeNote = (props: PromoCodeNoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { note, noteId } = usePromoContext("PromoCode.Note");
  const isOwn = local.children !== undefined;
  const state: PromoNoteState = {
    kind: () => note().kind,
    reason: () => note().reason,
    defaultChildren: () => <span data-promo-note="">{untrack(note).reason}</span>,
  };
  return (
    <p
      dir="auto"
      data-slot="promo-code-note"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.note, local.class)}
      data-promo-note={isOwn ? undefined : ""}
      id={noteId}
    >
      {isOwn ? renderChildren(local.children, state) : untrack(note).reason}
    </p>
  );
};
