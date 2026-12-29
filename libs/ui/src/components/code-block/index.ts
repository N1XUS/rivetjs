import {
  CodeBlockCode,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockLanguage,
  CodeBlockRoot,
} from "./code-block.tsx";
import type {
  CodeBlockCodeProps,
  CodeBlockCopyButtonProps,
  CodeBlockHeaderProps,
  CodeBlockLanguageProps,
  CodeBlockRootProps,
} from "./code-block.tsx";

/** Code in colours, with the name of its language and a button that copies it. */
export const CodeBlock = Object.assign(CodeBlockRoot, {
  Root: CodeBlockRoot,
  Header: CodeBlockHeader,
  Language: CodeBlockLanguage,
  Code: CodeBlockCode,
  CopyButton: CodeBlockCopyButton,
});

/** The props of the parts by name, such as `CodeBlock["CodeProps"]`. */
export type CodeBlock = {
  Props: CodeBlockRootProps;
  RootProps: CodeBlockRootProps;
  HeaderProps: CodeBlockHeaderProps;
  LanguageProps: CodeBlockLanguageProps;
  CodeProps: CodeBlockCodeProps;
  CopyButtonProps: CodeBlockCopyButtonProps;
};

export {
  CodeBlockRoot,
  CodeBlockHeader,
  CodeBlockLanguage,
  CodeBlockCode,
  CodeBlockCopyButton,
} from "./code-block.tsx";
export type {
  CodeBlockRootProps,
  CodeBlockRootProps as CodeBlockProps,
  CodeBlockHeaderProps,
  CodeBlockLanguageProps,
  CodeBlockCodeProps,
  CodeBlockCopyButtonProps,
} from "./code-block.tsx";

export { codeBlockVariants } from "../../../styles/src/components/code-block/index.ts";

export type { CodeBlockVariants } from "../../../styles/src/components/code-block/index.ts";
