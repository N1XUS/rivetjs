import {
  ChatLoaderDots,
  ChatLoaderPulse,
  ChatLoaderSkeleton,
  ChatLoaderSkeletonAvatar,
  ChatLoaderSkeletonBlock,
  ChatLoaderSkeletonLine,
  ChatLoaderSpinner,
} from "./chat-loader.tsx";
import type {
  ChatLoaderPartProps,
  ChatLoaderSkeletonLineProps,
  ChatLoaderSkeletonProps,
  ChatLoaderSpinnerProps,
  ChatLoaderStatusProps,
} from "./chat-loader.tsx";

/**
 * What a chat shows between the question and the first word of the answer: dots, a pulse, a spinner or a
 * grey shape.
 */
export const ChatLoader = {
  Dots: ChatLoaderDots,
  Pulse: ChatLoaderPulse,
  Spinner: ChatLoaderSpinner,
  Skeleton: ChatLoaderSkeleton,
  SkeletonAvatar: ChatLoaderSkeletonAvatar,
  SkeletonBlock: ChatLoaderSkeletonBlock,
  SkeletonLine: ChatLoaderSkeletonLine,
};

/** The props of the parts by name, such as `ChatLoader["SkeletonProps"]`. */
export type ChatLoader = {
  StatusProps: ChatLoaderStatusProps;
  SpinnerProps: ChatLoaderSpinnerProps;
  SkeletonProps: ChatLoaderSkeletonProps;
  SkeletonLineProps: ChatLoaderSkeletonLineProps;
  PartProps: ChatLoaderPartProps;
};

export {
  ChatLoaderDots,
  ChatLoaderPulse,
  ChatLoaderSpinner,
  ChatLoaderSkeleton,
  ChatLoaderSkeletonAvatar,
  ChatLoaderSkeletonBlock,
  ChatLoaderSkeletonLine,
} from "./chat-loader.tsx";
export type {
  ChatLoaderStatusProps,
  ChatLoaderSpinnerProps,
  ChatLoaderSkeletonProps,
  ChatLoaderSkeletonLineProps,
  ChatLoaderPartProps,
} from "./chat-loader.tsx";

export { chatLoaderVariants } from "../../../styles/src/components/chat-loader/index.ts";

export type { ChatLoaderVariants } from "../../../styles/src/components/chat-loader/index.ts";
