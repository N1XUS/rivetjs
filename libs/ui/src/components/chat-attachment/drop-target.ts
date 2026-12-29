import { dragHasFiles, selectedFiles } from "@rivetjs/cdk/chat";

/** What decides which files are taken. */
export interface FileFilter {
  /** The `accept` list of the file input. */
  accept: string | undefined;
  /** Whether more than one file can be taken at once. */
  multiple: boolean;
  /** Takes no files at all, for example during an upload. */
  isDisabled: boolean;
}

/** The place for files that an event happened in, if there is one. */
const dropzoneOf = (event: DragEvent): Element | null | undefined =>
  (event.target as Element | null)?.closest?.("[data-chat-dropzone]");

/** Marks the place that dragged files are over and lets the browser drop them there. */
export const markDropTarget = (event: DragEvent, isDisabled: boolean): void => {
  const zone = dropzoneOf(event);
  if (isDisabled || !zone || !dragHasFiles(event)) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
  zone.setAttribute("data-drop-target", "true");
};

/** Takes the mark away once the files are outside, not when they pass over a child. */
export const unmarkDropTarget = (event: DragEvent): void => {
  const zone = dropzoneOf(event);
  const next = event.relatedTarget as Node | null;
  const isInside = next && zone?.contains(next);
  if (!isInside) zone?.removeAttribute("data-drop-target");
};

/** Ends the drag and gives the files that can be taken, often none. */
export const takeDroppedFiles = (event: DragEvent, filter: FileFilter): File[] => {
  const zone = dropzoneOf(event);
  zone?.removeAttribute("data-drop-target");
  if (!zone || filter.isDisabled || !dragHasFiles(event)) return [];
  event.preventDefault();
  return selectedFiles(event.dataTransfer?.files, filter.accept, filter.multiple);
};
