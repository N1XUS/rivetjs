import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { Link as LinkPrimitive } from "@rivetjs/cdk/link";
import type { LinkProps as LinkPrimitiveProps } from "@rivetjs/cdk/link";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ChatListViewVariants } from "../../../styles/src/components/chat-list-view/index.ts";
import { chatListViewVariants } from "../../../styles/src/components/chat-list-view/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { hasLiveProp, splitLive } from "../../utils/live.tsx";

const SLOTS = chatListViewVariants();

/** Props of a part: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of the list. `variant="compact"` draws every conversation in one line. */
interface ChatListViewRootProps extends DivProps, ChatListViewVariants {}

/** The list of conversations beside a chat. Put it into a `nav` with a name of its own. */
const ChatListViewRoot = (props: ChatListViewRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "variant"]);
  const variant = local.variant ?? "default";
  return (
    <div
      class={chatListViewVariants({ variant }).base({ class: local.class })}
      data-slot="chat-list-view"
      data-variant={variant}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of our own for one conversation, whether it is a link or a button. */
interface ChatListViewItemExtras {
  /** Marks the conversation that is open now, also for screen readers. */
  isCurrent?: boolean | (() => boolean);
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The parts of the row, in your order. */
  children?: Content;
}

/** Props of one conversation. With `href` it is a link, without it a button with `onPress`. */
type ChatListViewItemProps = ChatListViewItemExtras &
  (
    | (Omit<ButtonPrimitiveProps, "class" | "children"> & {
        /** Left out: the row is a button. */
        href?: undefined;
      })
    | (Omit<LinkPrimitiveProps, "class" | "children"> & {
        /** The address of the conversation: the row is a link. */
        href: string;
      })
  );

/** The props that the body reads, the same for a link and a button. */
type ChatListViewItemLiveProps = ChatListViewItemExtras & {
  /** The address of the conversation, `undefined` for a button. */
  href?: string;
};

/** One conversation of the list, a link or a button. */
const ChatListViewItem = (props: ChatListViewItemProps): JSX.Element => {
  const [local, rest] = splitLive(props as ChatListViewItemLiveProps, ["isCurrent", "class", "children"]);
  const href = rest.href;
  const currentValue = href === undefined ? "true" : "page";
  /** Whether the conversation is open now, for a plain value and for a function. */
  const isCurrent = (): boolean =>
    !!(typeof local.isCurrent === "function" ? local.isCurrent() : local.isCurrent);
  const canChange = typeof local.isCurrent === "function" || hasLiveProp(local, ["isCurrent"]);
  const fixedValue = !canChange && isCurrent() ? currentValue : undefined;
  const fixedMark = !canChange && isCurrent() ? "true" : undefined;
  // Made here and not outside, because a page from the server keeps them.
  /** What screen readers hear about the open conversation, as a function when it can change. */
  const current = canChange ? () => (isCurrent() ? currentValue : undefined) : fixedValue;
  /** The mark of the open conversation for the stylesheet, as a function when it can change. */
  const dataCurrent = canChange ? () => (isCurrent() ? "true" : undefined) : fixedMark;
  const cls = composeSlotClassName(SLOTS.item, local.class) ?? "";
  const children = local.children;
  if (href === undefined)
    return (
      <ButtonPrimitive
        {...(rest as ButtonPrimitiveProps)}
        class={cls}
        data-slot="chat-list-view-item"
        aria-current={current as never}
        data-current={dataCurrent as never}
      >
        {children}
      </ButtonPrimitive>
    );
  return (
    <LinkPrimitive
      {...(rest as LinkPrimitiveProps)}
      class={cls}
      data-slot="chat-list-view-item"
      aria-current={current as never}
      data-current={dataCurrent as never}
    >
      {children}
    </LinkPrimitive>
  );
};

/** Makes a part that is only a `span` with a class of ours. */
const part =
  (slot: "icon" | "itemContent" | "title" | "preview" | "meta" | "section", dataSlot: string) =>
  (props: DivProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <span class={composeSlotClassName(SLOTS[slot], local.class)} data-slot={dataSlot} {...(rest as {})}>
        {local.children}
      </span>
    );
  };

/** The place at the start, for an icon or a face. */
const ChatListViewIcon = part("icon", "chat-list-view-icon");
/** The column in the middle, for title and preview. */
const ChatListViewItemContent = part("itemContent", "chat-list-view-item-content");
/** The name of the conversation, the first line of the row. */
const ChatListViewTitle = part("title", "chat-list-view-title");
/** The quieter line under the title, as a rule the last message. */
const ChatListViewPreview = part("preview", "chat-list-view-preview");
/** The place at the end, for a time or a number of new messages. */
const ChatListViewMeta = part("meta", "chat-list-view-meta");

/** The heading above conversations that belong together, such as "Today" or "Last week". */
const ChatListViewSection = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <div
      class={composeSlotClassName(SLOTS.section, local.class)}
      data-slot="chat-list-view-section"
      {...rest}
    >
      {local.children}
    </div>
  );
};

export {
  ChatListViewRoot,
  ChatListViewItem,
  ChatListViewIcon,
  ChatListViewItemContent,
  ChatListViewTitle,
  ChatListViewPreview,
  ChatListViewMeta,
  ChatListViewSection,
};
export type { ChatListViewRootProps, ChatListViewItemProps, DivProps as ChatListViewPartProps };
