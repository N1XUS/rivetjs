import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatLoaderVariants } from "../../../styles/src/components/chat-loader/index.ts";
import { skeletonVariants } from "../../../styles/src/components/skeleton/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SpinnerRoot } from "../spinner/spinner.tsx";

const SLOTS = chatLoaderVariants();
const SKELETON = skeletonVariants({ animationType: "shimmer" }).base();

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. A grey circle and a grey line stay empty. */
  children?: Content;
};

/** Props that all loaders share, each of which tells screen readers that something is on its way. */
interface ChatLoaderStatusProps extends DivProps {
  /** What screen readers say while it is there, such as "Thinking". @default "Loading" */
  "aria-label"?: string;
}

/** Three dots that hop one after the other until the first word is there. */
const ChatLoaderDots = (props: ChatLoaderStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label"]);
  const dot = SLOTS.dot();
  return (
    <div
      class={composeSlotClassName(SLOTS.dots, local.class)}
      role="status"
      aria-label={local["aria-label"] ?? "Loading"}
      data-slot="chat-loader-dots"
      {...rest}
    >
      <span class={dot} aria-hidden="true" />
      <span class={dot} aria-hidden="true" />
      <span class={dot} aria-hidden="true" />
      {local.children}
    </div>
  );
};

/** One dot that shrinks, fades and comes back until the first word is there. */
const ChatLoaderPulse = (props: ChatLoaderStatusProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.pulse, local.class)}
      role="status"
      aria-label={local["aria-label"] ?? "Loading"}
      data-slot="chat-loader-pulse"
      {...rest}
    >
      <span class={SLOTS.pulseDot()} aria-hidden="true" />
      {local.children}
    </div>
  );
};

/** Props of the turning ring and how large it is. */
interface ChatLoaderSpinnerProps extends ChatLoaderStatusProps {
  /** How large the ring is. @default "sm" */
  size?: "sm" | "md" | "lg" | "xl";
}

/** The ring of `Spinner` that turns until the first word is there. */
const ChatLoaderSpinner = (props: ChatLoaderSpinnerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label", "size"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.spinner, local.class)}
      role="status"
      aria-label={local["aria-label"] ?? "Loading"}
      data-slot="chat-loader-spinner"
      {...rest}
    >
      <SpinnerRoot size={local.size ?? "sm"} role="presentation" aria-label={undefined} aria-hidden="true" />
      {local.children}
    </div>
  );
};

/** A grey circle where the picture of the message will stand. */
const ChatLoaderSkeletonAvatar = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={`${SKELETON} ${composeSlotClassName(SLOTS.avatar, local.class)}`}
      aria-hidden="true"
      data-slot="chat-loader-avatar"
      {...rest}
    />
  );
};

/** The column with the grey lines, beside the circle. */
const ChatLoaderSkeletonBlock = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.content, local.class)}
      aria-hidden="true"
      data-slot="chat-loader-content"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of one grey line and how long it is. */
interface ChatLoaderSkeletonLineProps extends DivProps {
  /** How long the line is, any CSS length or a percentage. @default "100%" */
  width?: string;
}

/** A grey line where a line of the answer will stand. */
const ChatLoaderSkeletonLine = (props: ChatLoaderSkeletonLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "width", "style"]);
  const width = local.width;
  return (
    <div
      class={`${SKELETON} ${composeSlotClassName(SLOTS.line, local.class)}`}
      style={width ? { width } : undefined}
      aria-hidden="true"
      data-slot="chat-loader-line"
      {...rest}
    />
  );
};

/** Props of the grey shape of a whole message. */
interface ChatLoaderSkeletonProps extends ChatLoaderStatusProps {
  /** How many lines there are, while you give no children. @default 3 */
  lines?: number;
  /** Leaves out the circle for the picture, while you give no children. @default false */
  hideAvatar?: boolean;
}

/**
 * The grey shape of a message before its words are there: a circle and some lines. Children take the place
 * of both.
 */
const ChatLoaderSkeleton = (props: ChatLoaderSkeletonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "aria-label", "lines", "hideAvatar"]);
  const count = Math.max(1, local.lines ?? 3);
  const widths = ["92%", "78%", "56%", "84%", "64%"];
  const children = local.children;
  return (
    <div
      class={composeSlotClassName(SLOTS.base, local.class)}
      role="status"
      aria-label={local["aria-label"] ?? "Loading"}
      data-slot="chat-loader"
      {...rest}
    >
      {children ?? [
        local.hideAvatar ? null : <ChatLoaderSkeletonAvatar />,
        <ChatLoaderSkeletonBlock>
          {Array.from({ length: count }, (_, i) => (
            <ChatLoaderSkeletonLine
              width={i === count - 1 && count > 1 ? "48%" : widths[i % widths.length]}
            />
          ))}
        </ChatLoaderSkeletonBlock>,
      ]}
    </div>
  );
};

export {
  ChatLoaderDots,
  ChatLoaderPulse,
  ChatLoaderSpinner,
  ChatLoaderSkeleton,
  ChatLoaderSkeletonAvatar,
  ChatLoaderSkeletonBlock,
  ChatLoaderSkeletonLine,
};
export type {
  ChatLoaderStatusProps,
  ChatLoaderSpinnerProps,
  ChatLoaderSkeletonProps,
  ChatLoaderSkeletonLineProps,
  DivProps as ChatLoaderPartProps,
};
