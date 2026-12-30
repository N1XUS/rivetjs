// Ported from HeroUI v3.2.6 packages/react/src/components/link/link.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Link as LinkPrimitive } from "@rivetjs/cdk/link";
import type { LinkProps as LinkPrimitiveProps } from "@rivetjs/cdk/link";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ArrowUpRight } from "lucide";

import type { LinkVariants } from "../../../styles/src/components/link/index.ts";
import { linkVariants } from "../../../styles/src/components/link/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/** What the root shares with the icon inside. Empty for an icon that stands outside of a `Link`. */
interface LinkContext {
  /** Set inside of a `Link`: parts outside of one take only the classes of the app. */
  inLink?: boolean;
}

/** Connects the link with the icon inside. */
const LinkContext = createContext<LinkContext>({});

/** What every `Link` shares, the same for all because it has no choices. */
const LINK_CONTEXT_VALUE: LinkContext = { inLink: true };

/** The classes of all parts, made once for the first link of the page. */
let SLOTS: ReturnType<typeof linkVariants> | undefined;
/** Gives the classes of all parts, and makes them the first time it is asked. */
const linkSlots = (): ReturnType<typeof linkVariants> => (SLOTS ??= linkVariants());

/** Gives a part its classes, or `undefined` when it stands outside of a `Link`. */
const useSlots = (): ReturnType<typeof linkVariants> | undefined =>
  useContext(LinkContext).inLink ? linkSlots() : undefined;

/** Props of the link: where it goes, where it opens, and whether it can be used. */
interface LinkRootProps extends LinkPrimitiveProps, LinkVariants {}

/** A link in the look of the library. The line under its words comes with the pointer or a press. */
const LinkRoot = (props: LinkRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  /** The class of the link, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class as never, linkSlots().base());
  // Written out, not through `liveClass`: only so can the build see that a plain link needs no code in the browser.
  const cls = hasLiveProp(local, ["class"]) ? (values: unknown) => renderClass(classOf(), values) : classOf();

  /** The link with its icon, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <LinkPrimitive data-slot="link" {...rest} class={cls as never}>
      {local.children}
    </LinkPrimitive>
  );

  return (
    <Provider token={LinkContext} value={LINK_CONTEXT_VALUE}>
      {content()}
    </Provider>
  );
};

/** Props of the icon beside the words, whatever element it is drawn as. */
interface LinkIconProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<E, undefined> {
  /** An icon of yours in place of the arrow. @default an arrow to the upper right */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the icon that is drawn as a `span`, the default. */
type LinkIconSpanProps = LinkIconProps & Omit<JSX.IntrinsicElements["span"], keyof LinkIconProps>;

/** A small icon beside the words of a link, for example to say that it leads to another site. */
const LinkIcon = <E extends keyof JSX.IntrinsicElements = "span">(
  props: LinkIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as LinkIconSpanProps, ["children", "class"]);
  const slots = useSlots();

  return (
    <dom.span
      class={composeSlotClassName(slots?.icon, local.class)}
      data-default-icon={!local.children ? "true" : undefined}
      data-slot="link-icon"
      {...rest}
    >
      {local.children ?? <Icon icon={ArrowUpRight} size={9} data-slot="link-default-icon" />}
    </dom.span>
  );
};

export { LinkRoot, LinkIcon };

export type { LinkRootProps, LinkIconProps, LinkIconSpanProps };
