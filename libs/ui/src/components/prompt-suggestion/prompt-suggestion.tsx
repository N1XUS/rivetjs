import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { PromptSuggestionVariants } from "../../../styles/src/components/prompt-suggestion/index.ts";
import { promptSuggestionVariants } from "../../../styles/src/components/prompt-suggestion/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

/** How the prompts look: a row of pills, or cards in a grid. */
type PromptSuggestionVariant = NonNullable<PromptSuggestionVariants["variant"]>;

/** Tells the parts whether they stand among pills or cards. */
const PromptSuggestionContext = createContext<{
  /** How the prompts look. Pills when nobody says so. */
  variant?: PromptSuggestionVariant;
}>({});

const SLOTS: Partial<Record<PromptSuggestionVariant, ReturnType<typeof promptSuggestionVariants>>> = {};
/** The classes of all parts for one look, made once. */
const slotsFor = (variant: PromptSuggestionVariant = "pill") =>
  (SLOTS[variant] ??= promptSuggestionVariants({ variant }));

/** Props of a plain part: the attributes of a `div`, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of the prompts as a whole. `variant` picks `"pill"`, the default, or `"card"`. */
interface PromptSuggestionRootProps extends DivProps, PromptSuggestionVariants {}

/** Prompts to start from, as pills or cards, usually above an empty composer. */
const PromptSuggestionRoot = (props: PromptSuggestionRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "variant"]);
  const variant = local.variant ?? "pill";
  /** The markup, in a function because the parts in it read the context. */
  const content = () => (
    <div
      class={slotsFor(variant).base({ class: local.class })}
      data-slot="prompt-suggestion"
      data-variant={variant}
      {...rest}
    >
      {local.children}
    </div>
  );
  return (
    <Provider token={PromptSuggestionContext} value={{ variant }}>
      {content()}
    </Provider>
  );
};

/** The parts that only hold what the app puts in. */
type Slot =
  | "header"
  | "title"
  | "description"
  | "items"
  | "itemTitle"
  | "itemDescription"
  | "itemMeta"
  | "itemTags"
  | "itemFooter";

/** Makes a part that is only an element with a class of ours. */
const part = (slot: Slot, dataSlot: string, tag: "div" | "span" | "p" | "h2" = "div") =>
  function PromptSuggestionPart(props: DivProps): JSX.Element {
    const [local, rest] = splitLive(props, ["children", "class"]);
    const cls = composeSlotClassName(
      slotsFor(useContext(PromptSuggestionContext).variant)[slot],
      local.class,
    );
    if (tag === "h2")
      return (
        <h2 class={cls} data-slot={dataSlot} {...(rest as {})}>
          {local.children}
        </h2>
      );
    if (tag === "p")
      return (
        <p class={cls} data-slot={dataSlot} {...(rest as {})}>
          {local.children}
        </p>
      );
    if (tag === "span")
      return (
        <span class={cls} data-slot={dataSlot} {...(rest as {})}>
          {local.children}
        </span>
      );
    return (
      <div class={cls} data-slot={dataSlot} {...rest}>
        {local.children}
      </div>
    );
  };

/** The block above the prompts, with `Title` and `Description`. */
const PromptSuggestionHeader = part("header", "prompt-suggestion-header");
/** The heading above the prompts, an `h2`. */
const PromptSuggestionTitle = part("title", "prompt-suggestion-title", "h2");
/** A line under the heading that says what the prompts are for. */
const PromptSuggestionDescription = part("description", "prompt-suggestion-description", "p");
/** The prompts themselves: a row of pills that wraps, or a grid of cards. */
const PromptSuggestionItems = part("items", "prompt-suggestion-items");
/** The name of a prompt at the top of its card. */
const PromptSuggestionItemTitle = part("itemTitle", "prompt-suggestion-item-title", "span");
/** What the prompt asks for, under its name. */
const PromptSuggestionItemDescription = part("itemDescription", "prompt-suggestion-item-description", "span");
/** A small quiet text on a card, such as a time or a number. */
const PromptSuggestionItemMeta = part("itemMeta", "prompt-suggestion-item-meta", "span");
/** The row for small labels on a card. */
const PromptSuggestionItemTags = part("itemTags", "prompt-suggestion-item-tags", "span");
/** The row at the bottom of a card. */
const PromptSuggestionItemFooter = part("itemFooter", "prompt-suggestion-item-footer", "span");

/** Props of one prompt, those of the cdk `Button`. `onPress` is where the app sends it. */
interface PromptSuggestionItemProps extends Omit<ButtonPrimitiveProps, "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** One prompt, a button. On a card it holds the `Item` parts, as a pill only its words. */
const PromptSuggestionItem = (props: PromptSuggestionItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const cls =
    composeSlotClassName(slotsFor(useContext(PromptSuggestionContext).variant).item, local.class) ?? "";
  return (
    <ButtonPrimitive class={cls} data-slot="prompt-suggestion-item" {...rest}>
      {local.children}
    </ButtonPrimitive>
  );
};

export {
  PromptSuggestionContext,
  PromptSuggestionRoot,
  PromptSuggestionHeader,
  PromptSuggestionTitle,
  PromptSuggestionDescription,
  PromptSuggestionItems,
  PromptSuggestionItem,
  PromptSuggestionItemTitle,
  PromptSuggestionItemDescription,
  PromptSuggestionItemMeta,
  PromptSuggestionItemTags,
  PromptSuggestionItemFooter,
};
export type { PromptSuggestionRootProps, PromptSuggestionItemProps, DivProps as PromptSuggestionPartProps };
