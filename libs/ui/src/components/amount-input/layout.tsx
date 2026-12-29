import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";

import { useAmount } from "./context.ts";
import { AmountInputKeypad } from "./keypad.tsx";
import { AmountInputNote } from "./note.tsx";
import { AmountInputResult } from "./result.tsx";
import { AmountInputSubmit } from "./submit.tsx";
import { AmountInputValue } from "./value.tsx";

/** Props of the layout inside the root. */
interface LayoutProps {
  /** What the app wrote between the tags of the root. */
  children?: Content;
}

/**
 * The children, and all parts when none of ours is in them. Two accessors, bound one after the other: when the second is asked, the
 * parts in the children have said that they are there. Children that are a single expression stay live this way.
 */
export const Layout = (props: LayoutProps): JSX.Element => {
  const context = useAmount("AmountInput");
  // A resumed page runs this twice: once to look, once to take over the server's nodes.
  context.hasParts = false;
  // Decided once: the parts drawn here say that they are there, too.
  let isWhole: boolean | undefined;
  /** Draws what the app wrote between the tags. */
  const content = (): Content => renderSlot(props.children);
  /** Draws all parts, unless the app has written its own layout. */
  const others = (): Content =>
    (isWhole ??= context.hasParts) ? null : (
      <>
        <AmountInputValue />
        <AmountInputNote />
        {untrack(context.hasKeypad) ? <AmountInputKeypad /> : null}
        {untrack(context.canSend) ? (
          <>
            <AmountInputResult />
            <AmountInputSubmit />
          </>
        ) : null}
      </>
    );
  return (
    <>
      {content}
      {others}
    </>
  );
};
