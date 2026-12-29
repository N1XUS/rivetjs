// Ported from HeroUI v3.2.6 packages/react/src/components/typography/typography.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Text as TextPrimitive } from "@rivetjs/cdk/text";
import type { TextProps } from "@rivetjs/cdk/text";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { TypographyVariants } from "../../../styles/src/components/typography/index.ts";
import { typographyVariants } from "../../../styles/src/components/typography/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";

/** The steps of the scale: six headings, three sizes of body text, and code. */
type TypographyType = NonNullable<TypographyVariants["type"]>;
/** The side the lines of a text keep to: start, center, end, or both with `justify`. */
type TypographyAlign = NonNullable<TypographyVariants["align"]>;
/** The colour of a text: that of all text, or a quieter one. */
type TypographyColor = NonNullable<TypographyVariants["color"]>;
/** How bold a text is, in place of the weight of its step. */
type TypographyWeight = NonNullable<TypographyVariants["weight"]>;

const defaultElementByType: Record<TypographyType, string> = {
  body: "p",
  "body-sm": "p",
  "body-xs": "p",
  code: "code",
  h1: "h1",
  h2: "h2",
  h3: "h3",
  h4: "h4",
  h5: "h5",
  h6: "h6",
};

/** Props of a text in one step of the scale. */
interface TypographyRootProps extends Omit<TextProps, "class" | "elementType"> {
  /** The side the lines keep to. `start` is the left one, and the right one in a text that runs from the right. @default "start" */
  align?: TypographyAlign;
  /** The text, with links or other elements in it. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The colour of the text: that of all text, or the quieter `"muted"`. @default "default" */
  color?: TypographyColor;
  /**
   * The step of the scale, which also picks the element: `h1` to `h6`, `code`, or `p` for body text. Read
   * once.
   *
   * @default "body"
   */
  type?: TypographyType;
  /** Keeps the text on one line and cuts it off where the room ends. @default false */
  truncate?: boolean;
  /** How bold the text is, in place of the weight of its step. */
  weight?: TypographyWeight;
}

const STYLE_PROPS = ["align", "class", "color", "truncate", "weight"] as const;

/** A text in one step of the scale, in the element that fits it. */
const TypographyRoot = (props: TypographyRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "type", ...STYLE_PROPS]);
  const type = local.type ?? "body";
  /** The class of the text, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    composeSlotClassName(
      typographyVariants({
        align: local.align ?? "start",
        color: local.color ?? "default",
        truncate: local.truncate,
        type,
        weight: local.weight,
      }).base,
      local.class,
    ) as string;
  /** The class, as a function when a prop that decides it can change. */
  const cls = hasLiveProp(local, STYLE_PROPS)
    ? (values: unknown) => renderClass(classOf(), values)
    : classOf();

  return (
    <TextPrimitive
      class={cls as string}
      data-slot="typography"
      data-type={type}
      elementType={defaultElementByType[type]}
      {...rest}
    >
      {local.children}
    </TextPrimitive>
  );
};

/** Props of a heading, those of a text and its level. */
interface HeadingProps extends Omit<TypographyRootProps, "type"> {
  /** The level in the outline of the page, 1 to 6, which also picks the size. Read once. @default 1 */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** A heading of one of six levels, `h1` to `h6`. */
const Heading = (props: HeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["level"]);
  const level = local.level ?? 1;

  return <TypographyRoot type={`h${level}` as TypographyType} {...rest} />;
};

/** Props of a paragraph, those of a text and its size. */
interface ParagraphProps extends Omit<TypographyRootProps, "type"> {
  /** How large the text is: as usual, smaller, or smallest. Read once. @default "base" */
  size?: "base" | "sm" | "xs";
}

/** A paragraph of body text in one of three sizes. */
const Paragraph = (props: ParagraphProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["size"]);
  const size = local.size ?? "base";
  const type = size === "base" ? "body" : (`body-${size}` as TypographyType);

  return <TypographyRoot type={type} {...rest} />;
};

/** Props of a short piece of code inside a text. */
interface CodeProps extends Omit<TypographyRootProps, "type"> {}

/** A short piece of code inside a text. For several lines use `CodeBlock`. */
const Code = (props: CodeProps): JSX.Element => {
  return <TypographyRoot type="code" {...props} />;
};

/** Props of an article whose elements get the look of the theme. */
interface ProseProps
  extends
    DOMRenderProps<"div", undefined>,
    Omit<JSX.IntrinsicElements["div"], "color" | "class" | "children"> {
  /** Plain elements such as `h2`, `p`, `ul` and `blockquote`, without classes of their own. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** A whole article of plain elements, each of which gets the look of the theme. */
const Prose = (props: ProseProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const slots = typographyVariants();

  return (
    <dom.div class={composeSlotClassName(slots.prose, local.class)} data-slot="prose" {...rest}>
      {local.children}
    </dom.div>
  );
};

export { Code, Heading, Paragraph, Prose, TypographyRoot };

export type { CodeProps, HeadingProps, ParagraphProps, ProseProps, TypographyRootProps };
