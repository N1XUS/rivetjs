import { PromptInputQueueReorderItem, PromptInputQueueReorderList } from "./prompt-input-queue-reorder.tsx";

/** The list and the row of a `PromptInput` queue that people can put into another order. */
export const PromptInputQueueReorder = {
  List: PromptInputQueueReorderList,
  Item: PromptInputQueueReorderItem,
};

export { PromptInputQueueReorderList, PromptInputQueueReorderItem } from "./prompt-input-queue-reorder.tsx";
export type {
  PromptInputQueueReorderListProps,
  PromptInputQueueReorderItemProps,
} from "./prompt-input-queue-reorder.tsx";
