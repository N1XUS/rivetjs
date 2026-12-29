import {
  PromptSuggestionDescription,
  PromptSuggestionHeader,
  PromptSuggestionItem,
  PromptSuggestionItemDescription,
  PromptSuggestionItemFooter,
  PromptSuggestionItemMeta,
  PromptSuggestionItemTags,
  PromptSuggestionItemTitle,
  PromptSuggestionItems,
  PromptSuggestionRoot,
  PromptSuggestionTitle,
} from "./prompt-suggestion.tsx";
import type {
  PromptSuggestionItemProps,
  PromptSuggestionPartProps,
  PromptSuggestionRootProps,
} from "./prompt-suggestion.tsx";

/** Prompts to start from, as pills or cards, usually above an empty composer. */
export const PromptSuggestion = Object.assign(PromptSuggestionRoot, {
  Root: PromptSuggestionRoot,
  Header: PromptSuggestionHeader,
  Title: PromptSuggestionTitle,
  Description: PromptSuggestionDescription,
  Items: PromptSuggestionItems,
  Item: PromptSuggestionItem,
  ItemTitle: PromptSuggestionItemTitle,
  ItemDescription: PromptSuggestionItemDescription,
  ItemMeta: PromptSuggestionItemMeta,
  ItemTags: PromptSuggestionItemTags,
  ItemFooter: PromptSuggestionItemFooter,
});

/** The props of the parts by name, such as `PromptSuggestion["ItemProps"]`. */
export type PromptSuggestion = {
  Props: PromptSuggestionRootProps;
  RootProps: PromptSuggestionRootProps;
  ItemProps: PromptSuggestionItemProps;
  PartProps: PromptSuggestionPartProps;
};

export {
  PromptSuggestionContext,
  PromptSuggestionRoot,
  PromptSuggestionHeader,
  PromptSuggestionTitle,
  PromptSuggestionDescription,
  PromptSuggestionItems,
  PromptSuggestionItem,
  PromptSuggestionItemTitle,
  PromptSuggestionItemDescription,
  PromptSuggestionItemMeta,
  PromptSuggestionItemTags,
  PromptSuggestionItemFooter,
} from "./prompt-suggestion.tsx";
export type {
  PromptSuggestionRootProps,
  PromptSuggestionRootProps as PromptSuggestionProps,
  PromptSuggestionItemProps,
  PromptSuggestionPartProps,
} from "./prompt-suggestion.tsx";

export { promptSuggestionVariants } from "../../../styles/src/components/prompt-suggestion/index.ts";

export type { PromptSuggestionVariants } from "../../../styles/src/components/prompt-suggestion/index.ts";
