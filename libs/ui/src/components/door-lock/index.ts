import { DoorLockButton, DoorLockGlyph } from "./button.tsx";
import type { DoorLockButtonProps, DoorLockGlyphProps } from "./button.tsx";
import { DoorLockRoot } from "./root.tsx";
import type { DoorLockRootProps } from "./root.tsx";
import { DoorLockHint, DoorLockRetryButton, DoorLockStatus, DoorLockText } from "./text.tsx";
import type {
  DoorLockHintProps,
  DoorLockRetryButtonProps,
  DoorLockStatusProps,
  DoorLockTextProps,
} from "./text.tsx";

/** One round button for a door: hold it to unlock, tap it to lock. */
export const DoorLock = Object.assign(DoorLockRoot, {
  Root: DoorLockRoot,
  Button: DoorLockButton,
  Glyph: DoorLockGlyph,
  Text: DoorLockText,
  Status: DoorLockStatus,
  Hint: DoorLockHint,
  RetryButton: DoorLockRetryButton,
});

/** The props of all parts by name, such as `DoorLock["RootProps"]`. */
export type DoorLock = {
  Props: DoorLockRootProps;
  RootProps: DoorLockRootProps;
  ButtonProps: DoorLockButtonProps;
  GlyphProps: DoorLockGlyphProps;
  TextProps: DoorLockTextProps;
  StatusProps: DoorLockStatusProps;
  HintProps: DoorLockHintProps;
  RetryButtonProps: DoorLockRetryButtonProps;
};

export type { DoorLockFace } from "@rivetjs/cdk/door-lock";
export { doorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
export type { DoorLockVariants } from "../../../styles/src/components/door-lock/index.ts";
export type { DoorLockGlyphState } from "./button.tsx";
export { useDoorLock } from "./context.ts";
export type { DoorLockState } from "./context.ts";
export type { DoorLockLabels } from "./labels.ts";
export type { DoorLockRootProps as DoorLockProps } from "./root.tsx";
export {
  DoorLockButton,
  DoorLockGlyph,
  DoorLockHint,
  DoorLockRetryButton,
  DoorLockRoot,
  DoorLockStatus,
  DoorLockText,
};
export type {
  DoorLockButtonProps,
  DoorLockGlyphProps,
  DoorLockHintProps,
  DoorLockRetryButtonProps,
  DoorLockRootProps,
  DoorLockStatusProps,
  DoorLockTextProps,
};
