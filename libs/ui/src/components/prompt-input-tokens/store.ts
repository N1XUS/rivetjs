import { findPromptTrigger, promptTokenText } from "@rivetjs/cdk/chat";
import type { PromptSegment, PromptTokenMatch, PromptTokenValue } from "@rivetjs/cdk/chat";
import { resumedId } from "@rivetjs/cdk/id";
import { controllable } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import { signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";

import type { PromptInputTokensOptions, PromptTokenAnchor } from "./types.ts";

/** Start and end of what is selected, counted in the whole text. */
type Selection = readonly [start: number, end: number];

/** What the pieces of the token field share. */
export interface TokenStore {
  /** The segments, held here or by the app. */
  state: ControlledState<PromptTokenValue, PromptSegment[]>;
  /** What is selected in the field. */
  selection: Signal<Selection>;
  /** Tells whether the field has the focus. */
  focused: Signal<boolean>;
  /** Start of the trigger that Escape has closed, -1 without one. */
  dismissed: Signal<number>;
  /** Tells that the app has closed the suggestions. */
  closed: Signal<boolean>;
  /** Id of the option that Enter would pick. */
  activeId: Signal<string | null>;
  /** Where the suggestions go, as it was last measured. */
  anchor: Signal<PromptTokenAnchor | null>;
  /** Id of the listbox, the same on the server and in the page. */
  listId: string;
  /** The field, once it has handled an event. */
  input: HTMLTextAreaElement | null;
  /** Finds the trigger before the caret, with the query after it. */
  match(): PromptTokenMatch | null;
  /** Tells whether the suggestions show. */
  isOpen(): boolean;
}

/** Creates what the pieces of the token field share. All of it is plain data, so it goes from the server to the page. */
export function createTokenStore(options: PromptInputTokensOptions): TokenStore {
  const { triggers = ["@", "/"], defaultValue = [], onChange } = options;
  const allowsSpaces = options.allowsSpaces === true;
  const state = controllable<PromptTokenValue, PromptSegment[]>(options.value, defaultValue, onChange);
  const end = promptTokenText(state.value()).length;
  const store: TokenStore = {
    state,
    selection: signal<Selection>([end, end], { equals: (a, b) => a[0] === b[0] && a[1] === b[1] }),
    focused: signal(false),
    dismissed: signal(-1),
    closed: signal(false),
    activeId: signal<string | null>(null),
    anchor: signal<PromptTokenAnchor | null>(null, { equals: false }),
    listId: resumedId(),
    input: null,
    match() {
      const [from, to] = store.selection();
      return from === to ? findPromptTrigger(state.value(), to, triggers, allowsSpaces) : null;
    },
    isOpen() {
      const active = store.match();
      return !!active && store.focused() && !store.closed() && store.dismissed() !== active.start;
    },
  };
  return store;
}
