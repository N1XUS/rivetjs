import type { Signal } from "@rivetjs/reactivity";
import { onCleanup } from "@rivetjs/reactivity";
import { Show, clientEvent, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { SLOTS } from "./context.ts";
import type { ChosenOnly } from "./context.ts";
import { createTitleKeys } from "./title-keys.ts";

/** Props of the line above a list that shows only what is chosen. */
interface ChosenTitleProps {
  /** Holds what the list is narrowed to. */
  only: Signal<ChosenOnly | null>;
  /** Brings all options back into the list. */
  onShowAll?: () => void;
}

/** The words above the narrowed list and the button that shows all options again. */
const ChosenBar = ({ only, onShowAll }: ChosenTitleProps): JSX.Element => {
  const button = createRef<HTMLButtonElement>();
  const keys = createTitleKeys(button);
  // On the window: the focus scope of the panel takes Tab on the document, before the list does.
  clientEvent(window, "keydown", (event: KeyboardEvent) => keys.onKeyDown(event), {
    capture: true,
    standalone: false,
  });
  onCleanup(keys.onBlur);
  return (
    <div class={SLOTS.title()} data-slot="selected-tags-title">
      <span>{only()?.labels?.chosen ?? "Selected"}</span>
      <button
        ref={button}
        type="button"
        tabIndex={-1}
        class={SLOTS.showAll()}
        onFocus={(event: FocusEvent) => keys.onFocus(event)}
        onBlur={() => keys.onBlur()}
        onMouseDown={(event: MouseEvent) => event.preventDefault()}
        onClick={() => {
          keys.goBack();
          only.set(null);
          onShowAll?.();
        }}
      >
        {only()?.labels?.showAll ?? "Show all"}
      </button>
    </div>
  );
};

/** Says that the list is not the whole one, with the way back. The next time the list opens it is whole again. */
export const ChosenTitle = ({ only, onShowAll }: ChosenTitleProps): JSX.Element => {
  onCleanup(() => only.set(null));
  return <Show when={() => only() !== null}>{() => <ChosenBar only={only} onShowAll={onShowAll} />}</Show>;
};
