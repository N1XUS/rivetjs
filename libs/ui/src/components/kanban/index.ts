import { KanbanCardList } from "./card-list.tsx";
import type { KanbanCardListProps } from "./card-list.tsx";
import { KanbanCard, KanbanCardContent, KanbanDragHandle, KanbanDropIndicator } from "./card.tsx";
import type { KanbanCardProps, KanbanDropIndicatorProps } from "./card.tsx";
import {
  KanbanColumn,
  KanbanColumnActions,
  KanbanColumnBody,
  KanbanColumnCount,
  KanbanColumnHeader,
  KanbanColumnIndicator,
  KanbanColumnTitle,
  KanbanScrollShadow,
} from "./column.tsx";
import type { KanbanColumnIndicatorProps } from "./column.tsx";
import type { KanbanComposerProps } from "./kanban-composer.tsx";
import { KanbanRoot } from "./root.tsx";
import type { KanbanRootProps } from "./root.tsx";

/** A board of columns whose cards are moved by dragging or with the keyboard. */
export const Kanban = Object.assign(KanbanRoot, {
  Root: KanbanRoot,
  Column: KanbanColumn,
  ColumnHeader: KanbanColumnHeader,
  ColumnIndicator: KanbanColumnIndicator,
  ColumnTitle: KanbanColumnTitle,
  ColumnCount: KanbanColumnCount,
  ColumnActions: KanbanColumnActions,
  ColumnBody: KanbanColumnBody,
  ScrollShadow: KanbanScrollShadow,
  CardList: KanbanCardList,
  Card: KanbanCard,
  CardContent: KanbanCardContent,
  DragHandle: KanbanDragHandle,
  DropIndicator: KanbanDropIndicator,
});

/** The props of the parts by name, such as `Kanban["CardProps"]`. */
export type Kanban = {
  Props: KanbanRootProps;
  RootProps: KanbanRootProps;
  ColumnIndicatorProps: KanbanColumnIndicatorProps;
  CardListProps: KanbanCardListProps;
  CardProps: KanbanCardProps;
  DropIndicatorProps: KanbanDropIndicatorProps;
  ComposerProps: KanbanComposerProps;
};

export { kanbanVariants } from "../../../styles/src/components/kanban/index.ts";
export type { KanbanVariants } from "../../../styles/src/components/kanban/index.ts";
export { KanbanCardList } from "./card-list.tsx";
export type { KanbanCardListProps } from "./card-list.tsx";
export { KanbanCard, KanbanCardContent, KanbanDragHandle, KanbanDropIndicator } from "./card.tsx";
export type { KanbanCardProps, KanbanDropIndicatorProps } from "./card.tsx";
export * from "./column.tsx";
export { KanbanContext, KanbanListContext } from "./context.ts";
export type { KanbanContextValue, KanbanListContextValue } from "./context.ts";
export { createKanban } from "./create-kanban.ts";
export type { Kanban as KanbanBoard, KanbanOptions } from "./create-kanban.ts";
export type { KanbanCardMove } from "./grab.ts";
// Not a part of `Kanban`: a board without it loads no button and no text field.
export { KanbanComposer } from "./kanban-composer.tsx";
export type { KanbanComposerProps } from "./kanban-composer.tsx";
export { KANBAN_MESSAGES } from "./messages.ts";
export type { KanbanMessages } from "./messages.ts";
export { KanbanRoot } from "./root.tsx";
export type { KanbanRootProps, KanbanRootProps as KanbanProps } from "./root.tsx";
