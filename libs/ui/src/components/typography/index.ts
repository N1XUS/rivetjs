// Ported from HeroUI v3.2.6 packages/react/src/components/typography/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Code, Heading, Paragraph, Prose, TypographyRoot } from "./typography.tsx";
import type {
  CodeProps,
  HeadingProps,
  ParagraphProps,
  ProseProps,
  TypographyRootProps,
} from "./typography.tsx";

/** Text in the sizes of the theme: headings, paragraphs, inline code and whole articles. */
export const Typography = Object.assign(TypographyRoot, {
  Code,
  Heading,
  Paragraph,
  Prose,
  Root: TypographyRoot,
});

/** The props of the parts by name, such as `Typography["HeadingProps"]`. */
export type Typography = {
  CodeProps: CodeProps;
  HeadingProps: HeadingProps;
  ParagraphProps: ParagraphProps;
  ProseProps: ProseProps;
  Props: TypographyRootProps;
  RootProps: TypographyRootProps;
};

export { Code, Heading, Paragraph, Prose, TypographyRoot };

export type {
  CodeProps,
  HeadingProps,
  ParagraphProps,
  ProseProps,
  TypographyRootProps,
  TypographyRootProps as TypographyProps,
} from "./typography.tsx";

export { typographyVariants } from "../../../styles/src/components/typography/index.ts";

export type { TypographyVariants } from "../../../styles/src/components/typography/index.ts";
