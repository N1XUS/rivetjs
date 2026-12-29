import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

/** What every element of yours gets, whichever part of the text it draws. */
export interface MarkdownElementProps {
  /** Our class for this element. There is none for `br`, `th` and `td`. */
  class?: string;
  /** What stands inside, drawn already. It grows by itself while an answer arrives. */
  children?: Content;
}

/** Draws one kind of element in place of ours. `P` are the attributes that only this element has. */
type Override<P = unknown> = (props: MarkdownElementProps & P) => JSX.Element;

/** What a heading of yours gets besides class and children. */
interface MarkdownHeadingProps {
  /** From 1 for the title of a page down to 6. */
  readonly level: 1 | 2 | 3 | 4 | 5 | 6;
}

/**
 * Elements of yours in place of ours, by the name of the HTML tag. Each one gets our `class`, the attributes of the element and its
 * `children`, and returns what stands on the page.
 */
export interface MarkdownComponents {
  /** Draws the headings written with one `#`. */
  h1?: Override<MarkdownHeadingProps>;
  /** Draws the headings written with two `#`. */
  h2?: Override<MarkdownHeadingProps>;
  /** Draws the headings written with three `#`. */
  h3?: Override<MarkdownHeadingProps>;
  /** Draws the headings written with four `#`. */
  h4?: Override<MarkdownHeadingProps>;
  /** Draws the headings written with five `#`. */
  h5?: Override<MarkdownHeadingProps>;
  /** Draws the headings written with six `#`. */
  h6?: Override<MarkdownHeadingProps>;
  /** Draws a paragraph. The text of a list without empty lines has none. */
  p?: Override;
  /** Draws a quote with all the blocks in it. */
  blockquote?: Override;
  /** Draws a list with bullets. `data-task` is there when it holds tasks. */
  ul?: Override<{ "data-task"?: "true" }>;
  /** Draws a numbered list. `start` is there when it does not begin at 1. */
  ol?: Override<{
    /** The number of the first entry, when it is not 1. */
    start?: number;
  }>;
  /** Draws one entry of a list. `data-task` is there for a task. */
  li?: Override<{ "data-task"?: "true" }>;
  /** Draws the line that divides two parts of the text. */
  hr?: Override;
  /** Draws a link, whose address is checked already. */
  a?: Override<{
    /** Where the link goes, safe to put into a page. */
    href: string;
    /** The words for a tooltip, when the source has some. */
    title?: string;
    /** Always `_blank`, so that the conversation stays open. */
    target: string;
    /** Keeps the other page from reaching this one. */
    rel: string;
  }>;
  /** Draws an image, whose address is checked already. */
  img?: Override<{
    /** Where the image comes from, safe to put into a page. */
    src: string;
    /** Says what the image shows, as plain text. */
    alt: string;
    /** The words for a tooltip, when the source has some. */
    title?: string;
    /** Loads the image when it comes near the screen. */
    loading: "lazy";
    /** Decodes the image beside the other work of the page. */
    decoding: "async";
  }>;
  /** Draws bold text, written between two `**`. */
  strong?: Override;
  /** Draws italic text, written between two `*`. */
  em?: Override;
  /** Draws text that was struck out with `~~`. */
  del?: Override;
  /** Draws code inside a line. Its text comes as `children`. */
  code?: Override;
  /** Draws a block of code in place of the whole `CodeBlock`. */
  pre?: Override<{
    /** The code, which grows while the answer arrives. */
    code: string;
    /** The language after the fence, `plaintext` without one. */
    language: string;
    /** Whether the block is complete, so that it can be highlighted. */
    closed: boolean;
  }>;
  /** Draws a table around its head and body. */
  table?: Override;
  /** Draws a cell of the head, with its alignment as `style`. */
  th?: Override<{
    /** Tells screen readers that the cell names its column. */
    scope: "col";
    /** The alignment of the column, when the source gives one. */
    style?: CellStyle;
  }>;
  /** Draws a cell below the head, with its alignment as `style`. */
  td?: Override<{
    /** The alignment of the column, when the source gives one. */
    style?: CellStyle;
  }>;
  /** Draws a line break that the source asks for. */
  br?: Override;
  /** Draws the box of a task, which gets no `children`. */
  input?: Override<{
    /** Always a checkbox, which only shows the state of the task. */
    type: "checkbox";
    /** Whether the task is done in the source. */
    checked: boolean;
    /** Always on: nobody can tick a task in an answer. */
    disabled: true;
    /** Says "Done" or "To do" to screen readers. */
    "aria-label": string;
  }>;
}

/** The alignment of a table column, as every cell of it gets it. */
export type CellStyle = {
  /** Where the text of the cell stands: left, center or right. */
  "text-align": string;
};

/** The elements of the app, or nothing when it has none. */
export type Overrides = MarkdownComponents | undefined;

/** Draws an element of the app when there is one for `tag`, else ours. Its props are only built when they are needed. */
export function drawWith<Tag extends keyof MarkdownComponents>(
  overrides: Overrides,
  tag: Tag,
  props: () => Parameters<NonNullable<MarkdownComponents[Tag]>>[0],
  ours: () => JSX.Element,
): JSX.Element {
  const theirs = overrides?.[tag] as ((props: unknown) => JSX.Element) | undefined;
  return theirs ? theirs(props()) : ours();
}
