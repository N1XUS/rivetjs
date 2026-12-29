import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { chatSourceVariants } from "../../../styles/src/components/chat-source/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { TooltipRoot } from "../tooltip/tooltip.tsx";
import { ChatSourceContext } from "./context.ts";
import type { ChatSourceType } from "./context.ts";
import { ChatSourcePreview, ChatSourceTrigger } from "./pill.tsx";
import { domainOf } from "./site.ts";

const SLOTS = chatSourceVariants();

/** What an app says about one source. */
export interface ChatSourceRootProps extends Omit<ElementProps<"span">, "title"> {
  /** Address of the page. Without one the source is a document. */
  href?: string;
  /** What the source is called. @default the domain of `href` */
  title?: string;
  /** Preview text; enables the hover preview. */
  description?: string;
  /** Force the preview on (custom `Preview`) or off. @default preset: on for URL sources and for sources with a `description`; composable: off */
  enablePreview?: boolean;
  /** Favicon image shown in the pill and the preview. */
  faviconUrl?: string;
  /** Whether it is a page or a document. @default "url" with an `href`, "document" otherwise */
  sourceType?: ChatSourceType;
  /** Custom composition (`ChatSource.Trigger` / `Icon` / `Title` / `Preview`); default: pill + preview. */
  children?: Content;
}

/** A pill for where a sentence comes from, with a small card about the source. */
export const ChatSourceRoot = (props: ChatSourceRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "href",
    "title",
    "description",
    "enablePreview",
    "faviconUrl",
    "sourceType",
    "children",
    "class",
  ]);
  const { children, description, href } = local;
  const sourceType = local.sourceType ?? (href ? "url" : "document");
  const context = {
    href,
    title: local.title,
    domain: domainOf(href),
    description,
    faviconUrl: local.faviconUrl,
    sourceType,
  };
  // A document without a description would only repeat its pill in the card.
  const isWorthACard = children == null && (!!description || sourceType === "url");
  const hasPreview = local.enablePreview ?? isWorthACard;
  const cls = composeSlotClassName(SLOTS.base, local.class);

  // Functions: the parts must be created inside the providers.
  /** The parts of the app, or our pill with its card. */
  const inner = () =>
    children != null ? (
      children
    ) : (
      <>
        <ChatSourceTrigger />
        {hasPreview ? <ChatSourcePreview /> : null}
      </>
    );
  /** The element around the pill, with a tooltip when there is a card. */
  const body = () => (
    <span data-slot="chat-source" {...rest} class={cls} data-source-type={sourceType}>
      {hasPreview ? (
        <TooltipRoot delay={300} shouldCloseOnPress={false}>
          {inner()}
        </TooltipRoot>
      ) : (
        inner()
      )}
    </span>
  );
  return (
    <Provider token={ChatSourceContext} value={context}>
      {body()}
    </Provider>
  );
};
