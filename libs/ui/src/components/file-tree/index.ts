import { FileTreeHeader, FileTreeItem, FileTreeRoot, FileTreeSection } from "./file-tree.tsx";
import type {
  FileTreeHeaderProps,
  FileTreeItemProps,
  FileTreeRootProps,
  FileTreeSectionProps,
} from "./file-tree.tsx";

/** A tree of files and folders, which people unfold, walk through with the arrow keys and choose from. */
export const FileTree = Object.assign(FileTreeRoot, {
  Root: FileTreeRoot,
  Item: FileTreeItem,
  Section: FileTreeSection,
  Header: FileTreeHeader,
});

/** The props of all parts by name, such as `FileTree["ItemProps"]`. */
export type FileTree = {
  Props: FileTreeRootProps;
  RootProps: FileTreeRootProps;
  ItemProps: FileTreeItemProps;
  SectionProps: FileTreeSectionProps;
  HeaderProps: FileTreeHeaderProps;
};

export { FileTreeRoot, FileTreeItem, FileTreeSection, FileTreeHeader } from "./file-tree.tsx";
export type {
  FileTreeRootProps,
  FileTreeRootProps as FileTreeProps,
  FileTreeItemProps,
  FileTreeSectionProps,
  FileTreeHeaderProps,
} from "./file-tree.tsx";
export { useFileTreeDrag } from "./use-file-tree-drag.tsx";
export type { UseFileTreeDragOptions, UseFileTreeDragResult } from "./use-file-tree-drag.tsx";

export { fileTreeVariants } from "../../../styles/src/components/file-tree/index.ts";

export type { FileTreeVariants } from "../../../styles/src/components/file-tree/index.ts";
