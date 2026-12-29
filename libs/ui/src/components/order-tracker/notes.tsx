import type { OrderNoteView } from "@rivetjs/cdk/order-tracker";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { orderTrackerVariants } from "../../../styles/src/components/order-tracker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { useTracker } from "./context.ts";
import { indexes } from "./indexes.ts";

const SLOTS = orderTrackerVariants();

/** Stands in a row that has no note. */
const NO_NOTE: OrderNoteView = { key: "", time: "", dateTime: "", text: "", isProblem: false };

/** The props of the latest notes, to draw each one yourself. */
export interface OrderTrackerNotesProps extends ElementProps<"ul"> {
  /** How many of the latest notes. Their places are there from the start, so nothing below moves. @default 3 */
  count?: number;
  /** Draws a place: `(note, index) => <OrderTracker.Note note={note()}>…</OrderTracker.Note>`. The notes move through the places. */
  children?: (note: () => OrderNoteView, index: number) => Content;
}

/** What has happened so far, the latest first. */
export const OrderTrackerNotes = (props: OrderTrackerNotesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "count", "ref"]);
  const { drawn } = useTracker("OrderTracker.Notes");
  return (
    <ul
      data-slot="order-tracker-notes"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.notes, local.class)}
      data-order-notes=""
    >
      <For each={indexes(local.count ?? 3)} by={(i) => i}>
        {(index) => {
          const i = untrack(index);
          /** The note that stands in this row right now. */
          const note = (): OrderNoteView => drawn()[i] ?? NO_NOTE;
          return local.children ? local.children(note, i) : <OrderTrackerNote note={note()} />;
        }}
      </For>
    </ul>
  );
};

/** What the function child of `OrderTracker.Note` gets. */
export interface OrderNoteState {
  /** The `id` you gave the note, to find what belongs to it. */
  id: () => string | undefined;
  /** When it happened, as people read it. */
  time: () => string;
  /** What happened, in the words of the app. */
  text: () => string;
  /** Tells whether something went wrong. */
  isProblem: () => boolean;
  /** The time and the words, as we draw them. */
  defaultChildren: () => Content;
}

const NoteContext = createContext<(() => OrderNoteView) | null>(null);

/** Gives a part the note it stands in, and names the part when there is none. */
const useNote = (part: string): (() => OrderNoteView) => {
  const note = useContext(NoteContext);
  if (!note) throw new Error(`${part} outside OrderTracker.Note`);
  return note;
};

/** The props of one row with a note. */
export interface OrderTrackerNoteProps extends ElementProps<"li"> {
  /** The note to show, from the function child of `Notes`. */
  note: OrderNoteView;
  /** In place of the time and the words. A function gets the note. Two columns, the first one as wide as its longest time. */
  children?: PartChildren<OrderNoteState>;
}

/** One row with the time and the words of a note. */
export const OrderTrackerNote = (props: OrderTrackerNoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "note", "ref"]);
  const first = untrack(() => local.note);
  /** The note as it is now: the row stays, the notes move through it. */
  const note = (): OrderNoteView => local.note;
  return (
    <li
      data-slot={local.children === undefined ? undefined : "order-tracker-note"}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.note, local.class)}
      data-none={first.key ? undefined : ""}
      data-order-note=""
      data-problem={first.isProblem ? "" : undefined}
    >
      {local.children === undefined ? (
        <>
          <NoteTime note={first} />
          <NoteText note={first} />
        </>
      ) : (
        <Provider token={NoteContext} value={note}>
          <Show when={() => local.note.key !== ""}>
            {() =>
              renderChildren(local.children, {
                id: () => local.note.id,
                time: () => local.note.time,
                text: () => local.note.text,
                isProblem: () => local.note.isProblem,
                defaultChildren: () => (
                  <>
                    <OrderTrackerNoteTime />
                    <OrderTrackerNoteText />
                  </>
                ),
              } satisfies OrderNoteState)
            }
          </Show>
        </Provider>
      )}
    </li>
  );
};

/** What the texts of a note need. */
interface NotePartProps {
  /** The note as the server drew it. */
  note: OrderNoteView;
}

/** The time of a note. The tracker writes it, unless there are children. */
const NoteTime = (props: PartProps<"time"> & NotePartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "note", "ref"]);
  return (
    <time
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.time, local.class)}
      dateTime={untrack(() => local.note.dateTime)}
      data-order-time={local.children === undefined ? "" : undefined}
    >
      {local.children ?? untrack(() => local.note.time)}
    </time>
  );
};

/** The words of a note. The tracker writes them, unless there are children. */
const NoteText = (props: PartProps<"span"> & NotePartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "note", "ref"]);
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.text, local.class)}
      data-order-text={local.children === undefined ? "" : undefined}
    >
      {local.children ?? untrack(() => local.note.text)}
    </span>
  );
};

/** The props of the time in a note of yours. `children` replaces it. */
export interface OrderTrackerNoteTimeProps extends PartProps<"time"> {}

/** When it happened, for a note that you lay out yourself. */
export const OrderTrackerNoteTime = (props: OrderTrackerNoteTimeProps): JSX.Element => {
  const note = untrack(useNote("OrderTracker.NoteTime"));
  return <NoteTime {...props} note={note} />;
};

/** The props of the words in a note of yours. `children` replaces them. */
export interface OrderTrackerNoteTextProps extends PartProps<"span"> {}

/** What happened, for a note that you lay out yourself. */
export const OrderTrackerNoteText = (props: OrderTrackerNoteTextProps): JSX.Element => {
  const note = untrack(useNote("OrderTracker.NoteText"));
  return <NoteText {...props} note={note} />;
};
