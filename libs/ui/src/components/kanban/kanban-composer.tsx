import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import { Icon } from "@rivetjs/kit/icon";
import { signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Plus } from "lucide";

import { kanbanVariants } from "../../../styles/src/components/kanban/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { ButtonRoot } from "../button/button.tsx";
import { InputRoot } from "../input/input.tsx";
import { TextFieldRoot } from "../textfield/textfield.tsx";

const SLOTS = kanbanVariants();

/** What the "add a card" row takes: your `onSubmit`, its words and its open state. */
export interface KanbanComposerProps {
  /** Called with the trimmed title (never empty). */
  onSubmit: (title: string) => void;
  /** Trigger text and the field's accessible name. @default "Add a card" */
  label?: string;
  /** Shown in the empty field until somebody types. @default "Card title" */
  placeholder?: string;
  /** Text of the button that adds the card. @default "Add card" */
  submitLabel?: string;
  /** Text of the button that closes without adding. @default "Cancel" */
  cancelLabel?: string;
  /** Open state (value, two-way Signal or accessor). */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the form is open at first, when the component holds the state. @default false */
  defaultOpen?: boolean;
  /** Called when the form opens or closes, by a button, Escape or a submit. */
  onOpenChange?: (isOpen: boolean) => void;
  /** Stay open (field cleared, focused) after a submit, for the next card. @default false */
  keepOpen?: boolean;
  /** Trigger id; the input gets `${id}-input`, the Add button `${id}-submit`. */
  id?: string;
  /** Added to our classes on the row, and wins over them. */
  class?: string;
}

const TRIGGER = '[data-slot="kanban-composer-trigger"]';

/** The "add a card" row of a column: a trigger that opens an inline title form. */
export function KanbanComposer(props: KanbanComposerProps): JSX.Element {
  const { onSubmit, label, placeholder, submitLabel, cancelLabel, keepOpen, id, class: className } = props;
  const open = controllable(props.isOpen, props.defaultOpen ?? false, props.onOpenChange);
  const draft = signal("");
  const name = label ?? "Add a card";

  /** Closes the form and gives the focus back to the trigger, once that is drawn. */
  const close = (from: Element | null): void => {
    const composer = from?.closest('[data-slot="kanban-composer"]');
    draft.set("");
    setControlledValue(open, false);
    setTimeout(() => composer?.querySelector<HTMLElement>(TRIGGER)?.focus(), 0);
  };
  /** Hands the typed title to the app, then closes the form or empties it for the next card. */
  const submit = (event: SubmitEvent): void => {
    event.preventDefault();
    const title = draft().trim();
    if (!title) return;
    onSubmit(title);
    if (keepOpen) draft.set("");
    else close(event.currentTarget as Element);
  };
  /** Closes on Escape and keeps the key from a dialog around the board. */
  const closeOnEscape = (event: KeyboardEvent): void => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    close(event.currentTarget as Element);
  };
  return (
    <div class={composeSlotClassName(SLOTS.composer, className)} data-slot="kanban-composer">
      {open.value() ? (
        <form class={SLOTS.composerForm()} data-slot="kanban-composer-form" onSubmit={submit}>
          <TextFieldRoot aria-label={name} value={draft} autoFocus fullWidth>
            <InputRoot
              id={id ? `${id}-input` : undefined}
              placeholder={placeholder ?? "Card title"}
              onKeyDown={closeOnEscape}
            />
          </TextFieldRoot>
          <div class={SLOTS.composerActions()}>
            <ButtonRoot id={id ? `${id}-submit` : undefined} type="submit" size="sm">
              {submitLabel ?? "Add card"}
            </ButtonRoot>
            <ButtonRoot size="sm" variant="ghost" onPress={(event) => close(event.target)}>
              {cancelLabel ?? "Cancel"}
            </ButtonRoot>
          </div>
        </form>
      ) : (
        <ButtonRoot
          id={id}
          variant="ghost"
          size="sm"
          class={SLOTS.composerTrigger()}
          data-slot="kanban-composer-trigger"
          onPress={() => setControlledValue(open, true)}
        >
          <Icon icon={Plus} size={16} />
          {name}
        </ButtonRoot>
      )}
    </div>
  );
}
