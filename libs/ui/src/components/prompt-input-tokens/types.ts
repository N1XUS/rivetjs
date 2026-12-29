import type { PromptSegment, PromptTokenValue } from "@rivetjs/cdk/chat";
import type { Signal } from "@rivetjs/reactivity";

import type { Given } from "../../utils/given.ts";

/** What an app passes to `usePromptInputTokens`. */
export interface PromptInputTokensOptions {
  /** Strings that open the suggestions at a word boundary. @default ["@", "/"] */
  triggers?: readonly string[];
  /** The query may contain spaces (it ends at the first space otherwise). @default false */
  allowsSpaces?: boolean;
  /** The segments at the start, when nobody else holds them. @default [] */
  defaultValue?: PromptTokenValue;
  /** Controlled segments (value, Signal = two-way, or accessor). */
  value?: Given<PromptTokenValue>;
  /** Every change (typing, token insert / removal, `setValue`). */
  onChange?: (value: PromptSegment[]) => void;
}

/** Caret box relative to the suggestions' positioning container (px). */
export interface PromptTokenAnchor {
  /** Its left edge, from the left edge of the container. */
  x: number;
  /** Its upper edge, from the upper edge of the container. */
  top: number;
  /** Its lower edge, from the upper edge of the container. */
  bottom: number;
}

/** How a token goes into the text. */
export interface InsertTokenOptions {
  /** Puts a space after the token. @default true */
  appendSpace?: boolean;
  /** What the token stands for, such as the id of a person. */
  value?: string;
}

/** What `usePromptInputTokens` returns: the segments, the open trigger and the ways to change them. */
export interface PromptInputTokensState {
  /** The segments as they are now: text and tokens. */
  value: () => PromptTokenValue;
  /** Replaces all segments and puts the caret at the end. */
  setValue: (value: PromptTokenValue) => void;
  /** Flattened text (what Send submits). */
  text: () => string;
  /** The token field's textarea (null until it handled an event). */
  inputRef: () => HTMLTextAreaElement | null;
  /** Caret box for the suggestions (null while closed / unmeasured). */
  anchor: () => PromptTokenAnchor | null;
  /** Text typed after the active trigger ("" when none). */
  query: () => string;
  /** The trigger before the caret, or null when there is none. */
  trigger: () => string | null;
  /** Suggestions should show: a trigger is active, the field has focus, not dismissed / closed. */
  isOpen: () => boolean;
  /** Replace the active trigger + query with a token (`text` shown, `value` carried) and a trailing space. */
  insertToken: (text: string, options?: InsertTokenOptions) => void;
  /** Hide the suggestions until the next edit or caret move. */
  close: () => void;
  /** Id of the listbox, which the field and the options point to. @internal */
  listId: string;
  /** Id of the option that Enter would pick. @internal */
  activeId: Signal<string | null>;
  /** Start and end of what is selected, counted in the flattened text. @internal */
  selection: () => readonly [number, number];
  /** What the field does with its events. @internal */
  field: TokenFieldHandlers;
}

/** What the token field does with its events. */
export interface TokenFieldHandlers {
  /** The field got the focus: the suggestions may open. */
  focus: (el: HTMLTextAreaElement) => void;
  /** The focus left the field: the suggestions close. */
  blur: () => void;
  /** The text of the field has changed. */
  input: (el: HTMLTextAreaElement) => void;
  /** Handles a key. `true` when it is done with and the caller stops there. */
  keyDown: (el: HTMLTextAreaElement, event: KeyboardEvent) => boolean;
  /** The caret may have moved, by a key or by a press. */
  caret: (el: HTMLTextAreaElement) => void;
  /** The text of the field has scrolled, and its picture has to follow. */
  scroll: (el: HTMLTextAreaElement) => void;
  /** Highlights the option with this id. */
  activate: (id: string) => void;
}
