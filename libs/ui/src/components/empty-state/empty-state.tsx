// Ported from HeroUI v3.2.6 packages/react/src/components/empty-state/empty-state.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { EmptyStateVariants } from "../../../styles/src/components/empty-state/index.ts";
import { emptyStateVariants } from "../../../styles/src/components/empty-state/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** Props of what stands in place of a list, a table or a search without results. */
interface EmptyStateRootProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A sentence, or the parts for picture, title, text and buttons. @default "No results found" */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /**
   * How much room is around the text and how large it is: 4, 8 or 24 px and text of 12, 14 or 16 px. With
   * parts inside there is more room around them.
   * @default "md"
   */
  size?: EmptyStateVariants["size"];
  /** Draws a dashed border around the place with `outline`. @default "default" */
  variant?: EmptyStateVariants["variant"];
}

/** Props of the empty state that is drawn as a `div`, the default. */
type EmptyStateRootDivProps = EmptyStateRootProps &
  Omit<JSX.IntrinsicElements["div"], keyof EmptyStateRootProps>;

/** Fills the place of an empty list, table or search and says what to do now. */
const EmptyStateRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: EmptyStateRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as EmptyStateRootDivProps, ["children", "class", "size", "variant"]);

  return (
    <dom.div
      class={emptyStateVariants({ class: local.class, size: local.size, variant: local.variant })}
      data-slot="empty-state"
      {...rest}
    >
      {local.children || "No results found"}
    </dom.div>
  );
};

/** The class of a part, ours and the app's together. */
const partClass = (cls: string, extra: string | undefined): string => (extra ? `${cls} ${extra}` : cls);

/** Props of a plain part, header or content. */
type EmptyStatePartProps = Omit<JSX.IntrinsicElements["div"], "class"> & {
  /** What stands in this part, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Makes a plain part: a `div` with its class and your attributes. */
const part =
  (cls: string, dataSlot: string) =>
  (props: EmptyStatePartProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class"]);
    return (
      <div class={partClass(cls, local.class)} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** Holds picture, title and description, centered below each other. */
const EmptyStateHeader = part("empty-state__header", "empty-state-header");
/** Holds what people can do now: buttons, links or a field. */
const EmptyStateContent = part("empty-state__content", "empty-state-content");

/** Props of the place for a picture above the title. */
interface EmptyStateMediaProps extends EmptyStatePartProps {
  /** Puts an icon on a round neutral field with `icon`. @default "default" */
  variant?: "default" | "icon";
}

/** The place above the title for an icon, a face or a picture. */
const EmptyStateMedia = (props: EmptyStateMediaProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "variant"]);
  return (
    <div
      class={partClass("empty-state__media", local.class)}
      data-slot="empty-state-media"
      data-variant={local.variant ?? "default"}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the title, which is drawn as an `h3`. */
type EmptyStateTitleProps = Omit<JSX.IntrinsicElements["h3"], "class"> & {
  /** What is missing here, in a few words. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The title, which says in a few words what is missing. */
const EmptyStateTitle = (props: EmptyStateTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <h3 class={partClass("empty-state__title", local.class)} data-slot="empty-state-title" {...rest}>
      {local.children}
    </h3>
  );
};

/** Props of the text below the title, which is drawn as a `p`. */
type EmptyStateDescriptionProps = Omit<JSX.IntrinsicElements["p"], "class"> & {
  /** Why it is empty and what helps, in a sentence. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** The text below the title, which says why it is empty and what helps. */
const EmptyStateDescription = (props: EmptyStateDescriptionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <p
      class={partClass("empty-state__description", local.class)}
      data-slot="empty-state-description"
      {...rest}
    >
      {local.children}
    </p>
  );
};

export {
  EmptyStateRoot,
  EmptyStateHeader,
  EmptyStateMedia,
  EmptyStateTitle,
  EmptyStateDescription,
  EmptyStateContent,
};

export type {
  EmptyStateRootProps,
  EmptyStateRootDivProps,
  EmptyStatePartProps,
  EmptyStateMediaProps,
  EmptyStateTitleProps,
  EmptyStateDescriptionProps,
};
