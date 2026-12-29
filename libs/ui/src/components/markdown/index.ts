import { MarkdownRoot } from "./root.tsx";
import type { MarkdownProps } from "./root.tsx";

/** Shows Markdown of a model or a person safely, also while it arrives. */
export const Markdown = Object.assign(MarkdownRoot, { Root: MarkdownRoot });

/** The props by name, such as `Markdown["RootProps"]`. */
export type Markdown = {
  Props: MarkdownProps;
  RootProps: MarkdownProps;
};

export { markdownVariants } from "../../../styles/src/components/markdown/index.ts";
export type { MarkdownVariants } from "../../../styles/src/components/markdown/index.ts";
export type { MarkdownComponents, MarkdownElementProps } from "./overrides.ts";
export { MarkdownRoot } from "./root.tsx";
export type { MarkdownProps, MarkdownProps as MarkdownRootProps } from "./root.tsx";
