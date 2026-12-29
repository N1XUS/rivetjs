import type { MarkdownInline } from "@rivetjs/cdk/markdown";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
import { drawImage } from "./images.tsx";
import type { ImageProps } from "./images.tsx";
import { drawWith } from "./overrides.ts";
import type { Overrides } from "./overrides.ts";

const SLOTS = markdownVariants();

/** The way text gets onto the page: at once for finished text, letter by letter while it arrives. */
export interface Pen {
  /** The elements of the app that replace ours. */
  readonly overrides: Overrides;
  /** Draws plain text or code. */
  text(read: () => string): Content;
  /** Draws everything that stands in a line, a cell or a mark. */
  inline(read: () => readonly MarkdownInline[]): Content;
}

/** One kind of node, such as `NodeOf<"link">`. */
type NodeOf<Type extends MarkdownInline["type"]> = Extract<MarkdownInline, Record<"type", Type>>;

/** Draws one piece of a line. `read` gives its newest state, but its type never changes. */
export function drawInline(read: () => MarkdownInline, pen: Pen): JSX.Element {
  const first = read();
  switch (first.type) {
    case "text":
      return pen.text(() => (read() as NodeOf<"text">).value) as JSX.Element;
    case "code":
      return drawCode(() => (read() as NodeOf<"code">).value, pen);
    case "link":
      return drawLink(read as () => NodeOf<"link">, pen);
    case "image":
      return drawImageOf(first, pen.overrides);
    case "br":
      return drawWith(
        pen.overrides,
        "br",
        () => ({}),
        () => <br />,
      );
    default:
      return drawMark(first.type, () => (read() as NodeOf<"strong" | "em" | "del">).children, pen);
  }
}

/** Draws bold, italic or struck text. */
function drawMark(
  type: "strong" | "em" | "del",
  inside: () => readonly MarkdownInline[],
  pen: Pen,
): JSX.Element {
  const { overrides } = pen;
  switch (type) {
    case "strong":
      return drawWith(
        overrides,
        type,
        () => ({ class: SLOTS.strong(), children: pen.inline(inside) }),
        () => <strong class={SLOTS.strong()}>{pen.inline(inside)}</strong>,
      );
    case "em":
      return drawWith(
        overrides,
        type,
        () => ({ class: SLOTS.em(), children: pen.inline(inside) }),
        () => <em class={SLOTS.em()}>{pen.inline(inside)}</em>,
      );
    case "del":
      return drawWith(
        overrides,
        type,
        () => ({ class: SLOTS.del(), children: pen.inline(inside) }),
        () => <del class={SLOTS.del()}>{pen.inline(inside)}</del>,
      );
  }
}

/** Draws code inside a line. */
const drawCode = (text: () => string, pen: Pen): JSX.Element =>
  drawWith(
    pen.overrides,
    "code",
    () => ({ class: SLOTS.inlineCode(), children: pen.text(text) }),
    () => <code class={SLOTS.inlineCode()}>{pen.text(text)}</code>,
  );

/** Draws a link that opens beside the page. Its address can still change while it arrives. */
const drawLink = (read: () => NodeOf<"link">, pen: Pen): JSX.Element =>
  drawWith(
    pen.overrides,
    "a",
    () => ({
      class: SLOTS.link(),
      /** Gives the address as far as it has arrived. */
      get href() {
        return read().href;
      },
      /** Gives the words for the tooltip, if any have arrived. */
      get title() {
        return read().title;
      },
      target: "_blank",
      rel: "noopener noreferrer",
      children: pen.inline(() => read().children),
    }),
    () => (
      <a
        class={SLOTS.link()}
        href={read().href}
        title={read().title}
        target="_blank"
        rel="noopener noreferrer"
      >
        {pen.inline(() => read().children)}
      </a>
    ),
  );

/** Draws an image of the source, with the element of the app when it has one. */
function drawImageOf({ src, alt, title }: NodeOf<"image">, overrides: Overrides): JSX.Element {
  const props = {
    class: SLOTS.image(),
    src,
    alt,
    title,
    loading: "lazy",
    decoding: "async",
    referrerPolicy: "no-referrer",
  } satisfies ImageProps & JSX.IntrinsicElements["img"];
  return overrides?.img ? overrides.img(props) : drawImage(props);
}
