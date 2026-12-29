import {
  DropZoneArea,
  DropZoneDescription,
  DropZoneIcon,
  DropZoneInput,
  DropZoneLabel,
  DropZoneRoot,
  DropZoneTrigger,
} from "./drop-zone.tsx";
import {
  DropZoneFileFormatIcon,
  DropZoneFileInfo,
  DropZoneFileItem,
  DropZoneFileList,
  DropZoneFileMeta,
  DropZoneFileName,
  DropZoneFileProgress,
  DropZoneFileProgressFill,
  DropZoneFileProgressTrack,
  DropZoneFileRemoveTrigger,
  DropZoneFileRetryTrigger,
} from "./file-list.tsx";
import type {
  DropZoneAreaProps,
  DropZoneDivProps,
  DropZoneInputProps,
  DropZoneRootProps,
  DropZoneSpanProps,
  DropZoneTriggerProps,
} from "./drop-zone.tsx";
import type {
  DropZoneFileFormatIconProps,
  DropZoneFileItemProps,
  DropZoneFileListProps,
  DropZoneFileTriggerProps,
} from "./file-list.tsx";

/** An area for files that are dropped, pasted or picked, with a list of them below. */
export const DropZone = Object.assign(DropZoneRoot, {
  Root: DropZoneRoot,
  Area: DropZoneArea,
  Icon: DropZoneIcon,
  Label: DropZoneLabel,
  Description: DropZoneDescription,
  Input: DropZoneInput,
  Trigger: DropZoneTrigger,
  FileList: DropZoneFileList,
  FileItem: DropZoneFileItem,
  FileFormatIcon: DropZoneFileFormatIcon,
  FileInfo: DropZoneFileInfo,
  FileName: DropZoneFileName,
  FileMeta: DropZoneFileMeta,
  FileProgress: DropZoneFileProgress,
  FileProgressTrack: DropZoneFileProgressTrack,
  FileProgressFill: DropZoneFileProgressFill,
  FileRetryTrigger: DropZoneFileRetryTrigger,
  FileRemoveTrigger: DropZoneFileRemoveTrigger,
});

/** The props of all parts by name, such as `DropZone["FileItemProps"]`. */
export type DropZone = {
  Props: DropZoneRootProps;
  RootProps: DropZoneRootProps;
  AreaProps: DropZoneAreaProps;
  DivProps: DropZoneDivProps;
  SpanProps: DropZoneSpanProps;
  InputProps: DropZoneInputProps;
  TriggerProps: DropZoneTriggerProps;
  FileListProps: DropZoneFileListProps;
  FileItemProps: DropZoneFileItemProps;
  FileFormatIconProps: DropZoneFileFormatIconProps;
  FileTriggerProps: DropZoneFileTriggerProps;
};

export {
  DropZoneRoot,
  DropZoneArea,
  DropZoneIcon,
  DropZoneLabel,
  DropZoneDescription,
  DropZoneInput,
  DropZoneTrigger,
} from "./drop-zone.tsx";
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
} from "./file-list.tsx";
export type {
  DropZoneRootProps,
  DropZoneRootProps as DropZoneProps,
  DropZoneAreaProps,
  DropZoneDivProps,
  DropZoneSpanProps,
  DropZoneInputProps,
  DropZoneTriggerProps,
} from "./drop-zone.tsx";
export type {
  DropZoneFileListProps,
  DropZoneFileItemProps,
  DropZoneFileStatus,
  DropZoneFileFormatIconProps,
  DropZoneFileTriggerProps,
} from "./file-list.tsx";

export { dropZoneVariants } from "../../../styles/src/components/drop-zone/index.ts";

export type { DropZoneVariants } from "../../../styles/src/components/drop-zone/index.ts";
