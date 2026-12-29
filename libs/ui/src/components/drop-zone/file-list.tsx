import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { File as FileIcon, RotateCcw, X } from "lucide";

import { dropZoneVariants } from "../../../styles/src/components/drop-zone/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { ProgressBarFill, ProgressBarRoot, ProgressBarTrack } from "../progress-bar/progress-bar.tsx";
import type {
  ProgressBarFillDivProps,
  ProgressBarRootProps,
  ProgressBarTrackDivProps,
} from "../progress-bar/progress-bar.tsx";
import type { DropZoneDivProps, DropZoneSpanProps } from "./drop-zone.tsx";

const SLOTS = dropZoneVariants();

/** Props of the list below the area. */
type DropZoneFileListProps = Omit<JSX.IntrinsicElements["ul"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** One `DropZone.FileItem` for each file. */
  children?: Content;
};

/** The list of the files that were dropped or picked. The app holds them and draws the rows. */
const DropZoneFileList = (props: DropZoneFileListProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <ul class={composeSlotClassName(SLOTS.fileList, local.class)} data-slot="drop-zone-file-list" {...rest}>
      {local.children}
    </ul>
  );
};

/** How the upload of one file stands. */
type DropZoneFileStatus = "uploading" | "complete" | "failed";

/** Props of the row for one file. */
type DropZoneFileItemProps = Omit<JSX.IntrinsicElements["li"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the row says about the file: icon, name, progress, buttons. */
  children?: Content;
  /** How the upload of the file stands. A `failed` row gets a red border. */
  status?: DropZoneFileStatus;
};

/** The row for one file, with its name, how far the upload is, and its buttons. */
const DropZoneFileItem = (props: DropZoneFileItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "status"]);
  return (
    <li
      class={composeSlotClassName(SLOTS.fileItem, local.class)}
      data-slot="drop-zone-file-item"
      data-status={local.status}
      {...rest}
    >
      {local.children}
    </li>
  );
};

/** The colors an app can name, and the one of the theme that is drawn for each. */
const FORMAT_COLORS: Record<string, string> = {
  gray: "default",
  default: "default",
  blue: "accent",
  accent: "accent",
  green: "success",
  success: "success",
  orange: "warning",
  yellow: "warning",
  warning: "warning",
  red: "danger",
  danger: "danger",
};

/** Props of the sheet of paper with the format on it. */
type DropZoneFileFormatIconProps = DropZoneSpanProps & {
  /** The format written on the icon, such as `"PDF"` or `"JPG"`. */
  format?: string;
  /**
   * Color of the format: `gray`, `blue`, `green`, `orange`, `yellow`, `red` or one of the theme, such as
   * `accent`.
   * @default "gray"
   */
  color?: string;
};

/** A sheet of paper with the format of the file on it, to tell files apart at a glance. */
const DropZoneFileFormatIcon = (props: DropZoneFileFormatIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "format", "color"]);
  const color = FORMAT_COLORS[local.color ?? "gray"] ?? "default";
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.fileFormatIcon, local.class)}
      data-slot="drop-zone-file-format-icon"
      data-color={color}
      {...rest}
    >
      {local.children ?? <Icon icon={FileIcon} size={32} strokeWidth={1.5} />}
      {local.format ? <span class={SLOTS.fileFormatBadge()}>{local.format}</span> : null}
    </span>
  );
};

/** The column for the name of the file and the text below it. */
const DropZoneFileInfo = (props: DropZoneDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.fileInfo, local.class)} data-slot="drop-zone-file-info" {...rest}>
      {local.children}
    </div>
  );
};

/** The name of the file in its row. */
const DropZoneFileName = (props: DropZoneSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span class={composeSlotClassName(SLOTS.fileName, local.class)} data-slot="drop-zone-file-name" {...rest}>
      {local.children}
    </span>
  );
};

/** The smaller text below the name, for the size or what went wrong. */
const DropZoneFileMeta = (props: DropZoneSpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span class={composeSlotClassName(SLOTS.fileMeta, local.class)} data-slot="drop-zone-file-meta" {...rest}>
      {local.children}
    </span>
  );
};

/** How far the upload of a file is, as a small bar. Give it a `value`, and track and fill as children. */
const DropZoneFileProgress = (props: ProgressBarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "size"]);
  return (
    <ProgressBarRoot
      aria-label="Upload progress"
      size={local.size ?? "sm"}
      class={composeTwRenderProps(local.class as never, SLOTS.fileProgress()) as never}
      data-slot="drop-zone-file-progress"
      {...rest}
    />
  );
};

/** The line in which the progress of an upload grows. */
const DropZoneFileProgressTrack = (props: ProgressBarTrackDivProps): JSX.Element => (
  <ProgressBarTrack {...props} />
);
/** The part of the line that is already uploaded. */
const DropZoneFileProgressFill = (props: ProgressBarFillDivProps): JSX.Element => (
  <ProgressBarFill {...props} />
);

/** Props of the two icon buttons at the end of a row. */
type DropZoneFileTriggerProps = ButtonRootProps;

/** The button that uploads a file again after it failed. Your `onPress` does it. */
const DropZoneFileRetryTrigger = (props: DropZoneFileTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label"]);
  return (
    <ButtonRoot
      variant="ghost"
      size="sm"
      isIconOnly
      aria-label={local["aria-label"] ?? "Retry upload"}
      class={composeTwRenderProps(local.class as never, SLOTS.fileRetryTrigger())}
      data-slot="drop-zone-file-retry-trigger"
      {...rest}
    >
      {local.children ?? <Icon icon={RotateCcw} size={16} aria-hidden="true" />}
    </ButtonRoot>
  );
};

/** The button that takes a file out of the list. Your `onPress` does it. */
const DropZoneFileRemoveTrigger = (props: DropZoneFileTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label"]);
  return (
    <ButtonRoot
      variant="ghost"
      size="sm"
      isIconOnly
      aria-label={local["aria-label"] ?? "Remove file"}
      class={composeTwRenderProps(local.class as never, SLOTS.fileRemoveTrigger())}
      data-slot="drop-zone-file-remove-trigger"
      {...rest}
    >
      {local.children ?? <Icon icon={X} size={16} aria-hidden="true" />}
    </ButtonRoot>
  );
};

export {
  DropZoneFileList,
  DropZoneFileItem,
  DropZoneFileFormatIcon,
  DropZoneFileInfo,
  DropZoneFileName,
  DropZoneFileMeta,
  DropZoneFileProgress,
  DropZoneFileProgressTrack,
  DropZoneFileProgressFill,
  DropZoneFileRetryTrigger,
  DropZoneFileRemoveTrigger,
};
export type {
  DropZoneFileListProps,
  DropZoneFileItemProps,
  DropZoneFileStatus,
  DropZoneFileFormatIconProps,
  DropZoneFileTriggerProps,
};
