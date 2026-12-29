// Ported from HeroUI v3.2.6 packages/react/src/components/kbd/kbd.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { KbdVariants } from "../../../styles/src/components/kbd/index.ts";
import { kbdVariants } from "../../../styles/src/components/kbd/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

import type { KbdKey } from "./kbd.constants.ts";
import { kbdKeysLabelMap, kbdKeysMap } from "./kbd.constants.ts";

/** How the box looks: filled, or without a ground. */
type KbdVariant = NonNullable<KbdVariants["variant"]>;

/** What the box shares with its parts, so that they get the classes of its look. */
interface KbdContext {
  /** The look of the box. `null`: inside a `Kbd` without a variant, `undefined`: outside of a `Kbd`. */
  variant?: KbdVariant | null;
}

const KbdContext = createContext<KbdContext>({});

/** The functions that give the class of each part. */
type KbdSlots = ReturnType<typeof kbdVariants>;

/** The classes of all parts for each look, made once. `"none"` stands for no variant. */
const SLOTS: Record<string, KbdSlots> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (variant: KbdVariant | null | undefined): KbdSlots =>
  (SLOTS[variant ?? "none"] ??= kbdVariants({ variant: variant ?? undefined }));

/**
 * The classes for a part, `undefined` outside of a `Kbd`. Read it where the class is written, so it follows
 * the variant.
 */
const slotsOf = (context: KbdContext): KbdSlots | undefined => {
  const variant = context.variant;
  return variant === undefined ? undefined : slotsFor(variant);
};

/** Props of the box around a key or a shortcut. */
interface KbdRootProps<E extends keyof JSX.IntrinsicElements = "kbd"> extends DOMRenderProps<E, undefined> {
  /** `Kbd.Abbr` for the keys with a symbol and `Kbd.Content` for the letters. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** How the box looks: `"default"` with a ground, `"light"` without one. */
  variant?: KbdVariants["variant"];
}

/** Props of the box when it is a `kbd`, the default. */
type KbdRootKbdProps = KbdRootProps & Omit<JSX.IntrinsicElements["kbd"], keyof KbdRootProps>;

/** A key or a shortcut in a small box, as it looks on a keyboard. */
const KbdRoot = <E extends keyof JSX.IntrinsicElements = "kbd">(
  props: KbdRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as KbdRootKbdProps, ["children", "class", "variant"]);
  const contextValue: KbdContext = {
    get variant() {
      return local.variant ?? null;
    },
  };

  /** The markup, in a function because the parts in it read the context. */
  const content = () => (
    <dom.kbd {...rest} class={slotsFor(contextValue.variant).base({ class: local.class })}>
      {local.children}
    </dom.kbd>
  );

  return (
    <Provider token={KbdContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of a key that has a symbol, such as Command or Shift. */
interface KbdAbbrProps<E extends keyof JSX.IntrinsicElements = "abbr"> extends DOMRenderProps<E, undefined> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Which key it is. It picks the symbol that is shown and the name behind it. */
  keyValue: KbdKey;
}

/** Props of the symbol when it is an `abbr`, the default. */
type KbdAbbrAbbrProps = KbdAbbrProps & Omit<JSX.IntrinsicElements["abbr"], keyof KbdAbbrProps>;

/** The symbol of a key, such as that of Command or Shift, with its name as the `title`. */
const KbdAbbr = <E extends keyof JSX.IntrinsicElements = "abbr">(
  props: KbdAbbrProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as KbdAbbrAbbrProps, ["class", "keyValue"]);
  const context = useContext(KbdContext);

  return (
    <dom.abbr
      class={composeSlotClassName(slotsOf(context)?.abbr, local.class)}
      title={kbdKeysLabelMap[local.keyValue]}
      {...rest}
    >
      {kbdKeysMap[local.keyValue]}
    </dom.abbr>
  );
};

/** Props of the plain text in the box. */
interface KbdContentProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The letter or the word on the key, such as `K`. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the text when it is a `span`, the default. */
type KbdContentSpanProps = KbdContentProps & Omit<JSX.IntrinsicElements["span"], keyof KbdContentProps>;

/** The plain text in the box: a letter, a number or a word. */
const KbdContent = <E extends keyof JSX.IntrinsicElements = "span">(
  props: KbdContentProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as KbdContentSpanProps, ["class"]);
  const context = useContext(KbdContext);

  return <dom.span class={composeSlotClassName(slotsOf(context)?.content, local.class)} {...rest} />;
};

export { KbdRoot, KbdAbbr, KbdContent };

export type {
  KbdRootProps,
  KbdAbbrProps,
  KbdContentProps,
  KbdRootKbdProps,
  KbdAbbrAbbrProps,
  KbdContentSpanProps,
};
