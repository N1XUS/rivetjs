import { RunNoticeAction, RunNoticeMark, RunNoticeRoot, RunNoticeText } from "./run-notice.tsx";
import type { RunNoticeActionProps, RunNoticeRootProps } from "./run-notice.tsx";

/**
 * Why an answer broke off, in one line with one button. It comes out from under the text and folds back when
 * the answer goes on.
 */
export const RunNotice = Object.assign(RunNoticeRoot, {
  Root: RunNoticeRoot,
  Mark: RunNoticeMark,
  Text: RunNoticeText,
  Action: RunNoticeAction,
});

/** The props of all parts by name, such as `RunNotice["ActionProps"]`. */
export type RunNotice = {
  Props: RunNoticeRootProps;
  RootProps: RunNoticeRootProps;
  ActionProps: RunNoticeActionProps;
};

export { RunNoticeRoot, RunNoticeMark, RunNoticeText, RunNoticeAction, useRunNotice } from "./run-notice.tsx";
export type {
  RunNoticeReason,
  RunNoticeLabels,
  RunNoticeState,
  RunNoticeRootProps,
  RunNoticeActionProps,
  RunNoticeRootProps as RunNoticeProps,
} from "./run-notice.tsx";

export { runNoticeVariants } from "../../../styles/src/components/run-notice/index.ts";

export type { RunNoticeVariants } from "../../../styles/src/components/run-notice/index.ts";
