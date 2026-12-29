import type { MarkdownListItem } from "@rivetjs/cdk/markdown";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
import { drawWith } from "./overrides.ts";
import type { Overrides } from "./overrides.ts";

const SLOTS = markdownVariants();

/* Whole class strings, because the build has to prove that none of them needs tailwind-merge (`libs/compiler/class-merge.ts`). */

const ORDERED_LIST = "markdown__list markdown__list--ordered";

const HEADINGS = {
  1: "markdown__heading markdown__heading--1",
  2: "markdown__heading markdown__heading--2",
  3: "markdown__heading markdown__heading--3",
  4: "markdown__heading markdown__heading--4",
  5: "markdown__heading markdown__heading--5",
  6: "markdown__heading markdown__heading--6",
};

const LIVE_HEADINGS = {
  1: "markdown__heading markdown__heading--1 markdown__live",
  2: "markdown__heading markdown__heading--2 markdown__live",
  3: "markdown__heading markdown__heading--3 markdown__live",
  4: "markdown__heading markdown__heading--4 markdown__live",
  5: "markdown__heading markdown__heading--5 markdown__live",
  6: "markdown__heading markdown__heading--6 markdown__live",
};

/** Whether the element still grows, and what the app draws in place of ours. */
interface ElementOptions {
  /** Whether the element belongs to a text that still arrives. */
  isLive: boolean;
  /** The elements of the app that replace ours. */
  overrides: Overrides;
}

/** Draws a heading of one of the six levels. */
export function drawHeading(
  level: keyof typeof HEADINGS,
  children: Content,
  { isLive, overrides }: ElementOptions,
): JSX.Element {
  const classes = isLive ? LIVE_HEADINGS[level] : HEADINGS[level];
  const theirs = overrides?.[`h${level}`];
  if (theirs) return theirs({ class: classes, level, children });
  switch (level) {
    case 1:
      return <h1 class={classes}>{children}</h1>;
    case 2:
      return <h2 class={classes}>{children}</h2>;
    case 3:
      return <h3 class={classes}>{children}</h3>;
    case 4:
      return <h4 class={classes}>{children}</h4>;
    case 5:
      return <h5 class={classes}>{children}</h5>;
    case 6:
      return <h6 class={classes}>{children}</h6>;
  }
}

/** Draws a quote around the blocks that `inside` draws. */
export function drawQuote(inside: () => Content, { isLive, overrides }: ElementOptions): JSX.Element {
  const classes = isLive ? `${SLOTS.blockquote()} ${SLOTS.live()}` : SLOTS.blockquote();
  return drawWith(
    overrides,
    "blockquote",
    () => ({ class: classes, children: inside() }),
    () => <blockquote class={classes}>{inside()}</blockquote>,
  );
}

/** What stays the same about a list while it grows. */
interface ListKind {
  /** Whether the entries are numbered instead of marked with bullets. */
  readonly ordered: boolean;
  /** The number of the first entry. */
  readonly start: number;
}

/** Draws a list around its entries. `items` tells whether there are tasks among them. */
export function drawList(
  { ordered, start }: ListKind,
  items: () => readonly MarkdownListItem[],
  entries: Content,
  overrides: Overrides,
): JSX.Element {
  if (ordered) {
    const first = start === 1 ? undefined : start;
    return drawWith(
      overrides,
      "ol",
      () => ({ class: ORDERED_LIST, start: first, children: entries }),
      () => (
        <ol class={ORDERED_LIST} start={first}>
          {entries}
        </ol>
      ),
    );
  }
  /** Marks a list that holds at least one task. */
  const taskMark = () => (items().some(isTask) ? "true" : undefined);
  return drawWith(
    overrides,
    "ul",
    () => ({
      class: SLOTS.list(),
      /** Marks a list with a task, also when one comes later. */
      get "data-task"() {
        return taskMark();
      },
      children: entries,
    }),
    () => (
      <ul class={SLOTS.list()} data-task={taskMark()}>
        {entries}
      </ul>
    ),
  );
}

/** Tells whether an entry is a task, done or not. */
export const isTask = (item: MarkdownListItem): boolean => item.checked !== undefined;

/** What stands in an entry of a list. */
interface ItemContent {
  /** Gives the entry as the source has it now. */
  item: () => MarkdownListItem;
  /** The box of a task, or nothing for any other entry. */
  box: Content;
  /** Draws the blocks of the entry. */
  inside: () => Content;
}

/** Draws one entry of a list, with the box of a task before its text. */
export function drawItem(
  { item, box, inside }: ItemContent,
  { isLive, overrides }: ElementOptions,
): JSX.Element {
  const classes = isLive ? `${SLOTS.listItem()} ${SLOTS.live()}` : SLOTS.listItem();
  /** Marks an entry that is a task. */
  const taskMark = () => (isTask(item()) ? "true" : undefined);
  return drawWith(
    overrides,
    "li",
    () => ({
      class: classes,
      /** Marks an entry that turns out to be a task. */
      get "data-task"() {
        return taskMark();
      },
      children: [box, inside()],
    }),
    () => (
      <li class={classes} data-task={taskMark()}>
        {box}
        {inside()}
      </li>
    ),
  );
}

/** Draws the box of a task. It shows whether the task is done and cannot be ticked. */
export function drawCheckbox(item: () => MarkdownListItem, overrides: Overrides): JSX.Element {
  /** Says the state of the task to screen readers. */
  const label = (): string => (item().checked ? "Done" : "To do");
  return drawWith(
    overrides,
    "input",
    () => ({
      class: SLOTS.taskCheckbox(),
      type: "checkbox",
      /** Gives the newest state of the task as a boolean. */
      get checked() {
        return item().checked === true;
      },
      disabled: true,
      /** Says that state in words for screen readers. */
      get "aria-label"() {
        return label();
      },
    }),
    () => (
      <input
        class={SLOTS.taskCheckbox()}
        type="checkbox"
        checked={item().checked}
        disabled
        aria-label={label()}
      />
    ),
  );
}
