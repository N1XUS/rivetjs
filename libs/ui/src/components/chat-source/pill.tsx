import { focusableProps } from "@rivetjs/cdk/focusable";
import { mergeProps } from "@rivetjs/cdk/interactions/merge-props";
import type { TooltipTriggerState } from "@rivetjs/cdk/state/tooltip";
import { TooltipTriggerStateContext } from "@rivetjs/cdk/tooltip";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { FileText } from "lucide";

import { chatSourceVariants } from "../../../styles/src/components/chat-source/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { TooltipContent } from "../tooltip/tooltip.tsx";
import { ChatSourceContext } from "./context.ts";
import { initialOf } from "./site.ts";
import { tapSource } from "./tap.ts";

const SLOTS = chatSourceVariants();

/** Props of the pill, which takes every attribute of a link. */
export interface ChatSourceTriggerProps extends PartProps<"a"> {
  /** What stands in the pill. @default `Icon` and `Title` */
  children?: Content;
}

/** The pill itself: a link for a page, a word that can be focused for a document. */
export const ChatSourceTrigger = (props: ChatSourceTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "onClick", "onPointerDown"]);
  const context = useContext(ChatSourceContext);
  const card = useContext(TooltipTriggerStateContext) as TooltipTriggerState | null | undefined;
  // Older Safari does not say on a click what made it.
  const last = { pointer: "" };
  /** Remembers what presses, for the click that follows. */
  const down = (event: PointerEvent): void => {
    last.pointer = event.pointerType;
    appFirst(local.onPointerDown, event);
  };
  /** Lets a finger see the card before it follows the link. */
  const click = (event: MouseEvent): void => {
    const pointer = (event as PointerEvent).pointerType || last.pointer;
    if (appFirst(local.onClick, event) && card && pointer === "touch") tapSource(event, card);
  };
  const label = context.title ?? context.domain;
  const merged = mergeProps(focusableProps({}), rest as Record<string, unknown>);
  /** What stands in the pill, made where it is drawn. */
  const content = () =>
    local.children ?? (
      <>
        <ChatSourceIcon />
        <ChatSourceTitle />
      </>
    );
  if (context.href)
    return (
      <span class={SLOTS.trigger()} data-slot="chat-source-trigger">
        <a
          class={composeSlotClassName(SLOTS.triggerLink, local.class)}
          href={context.href}
          target="_blank"
          rel="noopener noreferrer"
          data-slot="chat-source-trigger-link"
          {...(merged as JSX.IntrinsicElements["a"])}
          onPointerDown={(event) => down(event)}
          onClick={(event) => click(event)}
          ref={merged.ref as never}
        >
          {content()}
        </a>
      </span>
    );
  return (
    <span class={SLOTS.trigger()} data-slot="chat-source-trigger">
      <span
        class={composeSlotClassName(SLOTS.triggerLink, local.class)}
        tabIndex={0}
        aria-label={label}
        data-slot="chat-source-trigger-link"
        {...(merged as JSX.IntrinsicElements["span"])}
        onPointerDown={(event) => down(event)}
        onClick={(event) => click(event)}
        ref={merged.ref as never}
      >
        {content()}
      </span>
    </span>
  );
};

/** Props of the icon at the start of the pill. */
export interface ChatSourceIconProps {
  /** Address of an icon to show instead. @default the root `faviconUrl` */
  faviconUrl?: string;
  /** An icon element of your own. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The icon of the page, a sheet for a document, or the first letter of the title. */
export const ChatSourceIcon = (props: ChatSourceIconProps): JSX.Element => {
  const [local] = splitLive(props, ["faviconUrl", "children", "class"]);
  const context = useContext(ChatSourceContext);
  const favicon = local.faviconUrl ?? context.faviconUrl;
  if (local.children != null)
    return (
      <span
        class={composeSlotClassName(SLOTS.icon, local.class)}
        aria-hidden="true"
        data-slot="chat-source-icon"
      >
        {local.children}
      </span>
    );
  if (favicon)
    return (
      <img
        class={composeSlotClassName(SLOTS.icon, local.class)}
        src={favicon}
        alt=""
        width={16}
        height={16}
        loading="lazy"
        data-slot="chat-source-icon"
      />
    );
  if (context.sourceType === "document")
    return (
      <Icon
        icon={FileText}
        size={14}
        class={composeSlotClassName(SLOTS.documentIcon, local.class)}
        aria-hidden="true"
        data-slot="chat-source-icon"
      />
    );
  const initial = initialOf(context.title ?? context.domain);
  return (
    <span
      class={composeSlotClassName(SLOTS.iconFallback, local.class)}
      aria-hidden="true"
      data-slot="chat-source-icon"
    >
      {initial}
    </span>
  );
};

/** Props of the words in the pill. */
export interface ChatSourceTitleProps {
  /** Words of your own for the pill. @default the title, else the domain or the address */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Names the source in the pill. */
export const ChatSourceTitle = (props: ChatSourceTitleProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatSourceContext);
  return (
    <span class={composeSlotClassName(SLOTS.title, local.class)} data-slot="chat-source-title">
      {local.children ?? context.title ?? context.domain ?? context.href}
    </span>
  );
};

/** Props of the small card about the source. */
export interface ChatSourcePreviewProps {
  /** Content of your own for the card. @default favicon + domain, title (else the URL), description */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The card below the pill. From pill to pill it is one card that moves. */
export const ChatSourcePreview = (props: ChatSourcePreviewProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "class"]);
  const context = useContext(ChatSourceContext);
  const site = context.domain ?? (context.sourceType === "document" ? "Document" : context.href);
  /** What stands in the card, made when it opens. */
  const content = () =>
    local.children ?? (
      <>
        <span class={SLOTS.previewSite()}>
          <ChatSourceIcon />
          <span class={SLOTS.previewDomain()}>{site}</span>
        </span>
        {context.title || context.href ? (
          <span class={SLOTS.previewTitle()}>{context.title ?? context.href}</span>
        ) : null}
        {context.description ? <span class={SLOTS.previewDescription()}>{context.description}</span> : null}
      </>
    );
  return (
    <TooltipContent
      class={composeSlotClassName(SLOTS.preview, local.class)}
      placement="bottom"
      offset={8}
      data-slot="chat-source-preview"
    >
      {content()}
    </TooltipContent>
  );
};
