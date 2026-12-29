// Ported from HeroUI v3.2.6 packages/react/src/components/card/card.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { CardVariants } from "../../../styles/src/components/card/index.ts";
import { cardVariants } from "../../../styles/src/components/card/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";

/** What the card shares with its parts. Empty for parts that stand outside of a `Card`. */
interface CardContext {
  /** The ground of the card, from the main surface to none. */
  variant?: CardVariants["variant"];
}

/** Connects the card with the parts inside. */
const CardContext = createContext<CardContext>({});

/** The functions that give the class of each part. */
type CardSlots = ReturnType<typeof cardVariants>;
/** The ground of a card, once the default is filled in. */
type CardVariant = NonNullable<CardVariants["variant"]>;

const SLOTS: Partial<Record<CardVariant, CardSlots>> = {};
/** The classes of all parts for one variant, made once. */
const slotsFor = (variant: CardVariant): CardSlots => (SLOTS[variant] ??= cardVariants({ variant }));

/**
 * The classes for a part, `undefined` outside of a `Card`. Read in the class of the part, so that a new
 * variant reaches it.
 */
const slotsOf = (context: CardContext): CardSlots | undefined => {
  const variant = context.variant;
  return variant === undefined ? undefined : slotsFor(variant);
};

/** Props of the card, the box around the parts. */
interface CardRootProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  /** The parts of the card, in your order. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /**
   * The ground of the card: the main surface, two other shades for a card on a card, or none.
   * @default "default"
   */
  variant?: CardVariants["variant"];
}

/** Props of the card that is drawn as a `div`, the default. */
type CardRootDivProps = CardRootProps & Omit<JSX.IntrinsicElements["div"], keyof CardRootProps>;

/** A box that keeps things together that belong together, such as a picture, a text and buttons. */
const CardRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: CardRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CardRootDivProps, ["children", "class", "variant"]);
  /** The variant of the card, `default` when nothing is given. */
  const variant = (): CardVariant => (local.variant === undefined ? "default" : local.variant) as CardVariant;
  const outerSurface = useContext(SurfaceContext);
  const contextValue: CardContext = {
    get variant() {
      return variant();
    },
  };
  // Components inside learn on which ground they stand: for a transparent card it is the one around it.
  const surfaceContextValue: {
    /** The ground that components inside see. */
    variant?: SurfaceVariants["variant"];
  } = {
    get variant() {
      const v = variant();
      return v === "transparent" ? outerSurface.variant : (v as SurfaceVariants["variant"]);
    },
  };

  /** The box itself, made inside of the providers so that its parts find the context. */
  const content = () => (
    <dom.div class={slotsFor(variant()).base({ class: local.class })} data-slot="card" {...rest}>
      {local.children}
    </dom.div>
  );

  return (
    <Provider token={CardContext} value={contextValue}>
      <Provider token={SurfaceContext} value={surfaceContextValue}>
        {content()}
      </Provider>
    </Provider>
  );
};

/** Props of the block at the top, which holds title and description. */
interface CardHeaderProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Usually `Card.Title` and `Card.Description`, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the header that is drawn as a `div`, the default. */
type CardHeaderDivProps = CardHeaderProps & Omit<JSX.IntrinsicElements["div"], keyof CardHeaderProps>;

/** The block at the top, which holds title and description. */
const CardHeader = <E extends keyof JSX.IntrinsicElements = "div">(
  props: CardHeaderProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CardHeaderDivProps, ["class"]);
  const context = useContext(CardContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.header, local.class)}
      data-slot="card-header"
      {...rest}
    />
  );
};

/** Props of the title of the card. */
interface CardTitleProps<E extends keyof JSX.IntrinsicElements = "h3"> extends DOMRenderProps<E, undefined> {
  /** The title, a few words that say what the card is about. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the title that is drawn as an `h3`, the default. */
type CardTitleH3Props = CardTitleProps & Omit<JSX.IntrinsicElements["h3"], keyof CardTitleProps>;

/** The title of the card. Use `render` for another level of heading. */
const CardTitle = <E extends keyof JSX.IntrinsicElements = "h3">(
  props: CardTitleProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CardTitleH3Props, ["class"]);
  const context = useContext(CardContext);

  return (
    <dom.h3
      class={composeSlotClassName(slotsOf(context)?.title, local.class)}
      data-slot="card-title"
      {...rest}
    />
  );
};

/** Props of the quieter text below the title. */
interface CardDescriptionProps<E extends keyof JSX.IntrinsicElements = "p"> extends DOMRenderProps<
  E,
  undefined
> {
  /** A sentence or two that say more than the title. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the description that is drawn as a `p`, the default. */
type CardDescriptionPProps = CardDescriptionProps &
  Omit<JSX.IntrinsicElements["p"], keyof CardDescriptionProps>;

/** The quieter text below the title. */
const CardDescription = <E extends keyof JSX.IntrinsicElements = "p">(
  props: CardDescriptionProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CardDescriptionPProps, ["class"]);
  const context = useContext(CardContext);

  return (
    <dom.p
      class={composeSlotClassName(slotsOf(context)?.description, local.class)}
      data-slot="card-description"
      {...rest}
    />
  );
};

/** Props of the main part of the card. */
interface CardContentProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What the card is there for: text, a picture, a form. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the content that is drawn as a `div`, the default. */
type CardContentDivProps = CardContentProps & Omit<JSX.IntrinsicElements["div"], keyof CardContentProps>;

/** The main part of the card, which takes the free height. */
const CardContent = <E extends keyof JSX.IntrinsicElements = "div">(
  props: CardContentProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CardContentDivProps, ["class"]);
  const context = useContext(CardContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.content, local.class)}
      data-slot="card-content"
      {...rest}
    />
  );
};

/** Props of the row at the bottom. */
interface CardFooterProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Usually buttons or a short note, side by side. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the footer that is drawn as a `div`, the default. */
type CardFooterDivProps = CardFooterProps & Omit<JSX.IntrinsicElements["div"], keyof CardFooterProps>;

/** The row at the bottom, where buttons or a short note stand. */
const CardFooter = <E extends keyof JSX.IntrinsicElements = "div">(
  props: CardFooterProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as CardFooterDivProps, ["class"]);
  const context = useContext(CardContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.footer, local.class)}
      data-slot="card-footer"
      {...rest}
    />
  );
};

export { CardRoot, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };

export type {
  CardRootProps,
  CardHeaderProps,
  CardTitleProps,
  CardDescriptionProps,
  CardContentProps,
  CardFooterProps,
  CardRootDivProps,
  CardHeaderDivProps,
  CardTitleH3Props,
  CardDescriptionPProps,
  CardContentDivProps,
  CardFooterDivProps,
};
