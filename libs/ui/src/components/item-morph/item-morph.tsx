import { ItemMorphPanel, closeItemMorph, createItemMorph } from "@rivetjs/cdk/morph/item";
import type { ItemMorph, ItemMorphOptions } from "@rivetjs/cdk/morph/item";
import type { Key } from "@rivetjs/cdk/listbox";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ItemMorphVariants } from "../../../styles/src/components/item-morph/index.ts";
import { itemMorphVariants } from "../../../styles/src/components/item-morph/index.ts";
import { ButtonRoot } from "../button/index.ts";
import type { ButtonRootProps } from "../button/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

/** What the panel shares with the parts inside. */
interface ItemMorphContext {
  /** The morph of the list, to close the panel. `undefined` outside of a panel. */
  morph?: ItemMorph;
  /** How the page behind the panel looks, for the classes of the close button. */
  backdrop?: ItemMorphVariants["backdrop"];
}

/** Connects the panel with the parts inside. */
const ItemMorphContext = createContext<ItemMorphContext>({});

/** The functions that give the class of each part. */
type ItemMorphSlots = ReturnType<typeof itemMorphVariants>;
/** The classes that were already made, by backdrop. */
const SLOTS: Record<string, ItemMorphSlots> = {};
/** The classes of all parts for one backdrop, made once. */
const slotsFor = (backdrop: ItemMorphVariants["backdrop"] = "blur"): ItemMorphSlots =>
  (SLOTS[backdrop] ??= itemMorphVariants({ backdrop }));

/**
 * One morph for all items of a list. Spread `itemMorphProps(morph)` on each item and give the morph to
 * `ItemMorph`.
 */
function useItemMorph(options?: ItemMorphOptions): ItemMorph {
  return createItemMorph(options);
}

/** Props of the panel an item grows into. */
interface ItemMorphRootProps extends ItemMorphVariants {
  /** The morph of the list, from `useItemMorph()`. */
  morph: ItemMorph;
  /** Name of the panel for screen readers. Without it the item that opened it gives the name. */
  "aria-label"?: string;
  /** Added to our classes of the surface that grows out of the item, and wins over them. */
  class?: string;
  /**
   * Added to our classes of the box around the content, and wins over them. Set the width here, such as
   * `w-80`.
   */
  panelClass?: string;
  /** Leaves the page behind the panel as it is, without a layer over it. */
  hideBackdrop?: boolean;
  /**
   * What stands in the panel. The function gets the key of the item that opened it, and runs only when one
   * does.
   */
  children: (key: () => Key | null) => Content;
}

/** The panel a list item grows into when it is held or right-clicked, for a preview or a few actions. */
const ItemMorphRoot = (props: ItemMorphRootProps): JSX.Element => {
  portalTheme();
  const morph = props.morph;
  const backdrop = props.backdrop ?? "blur";
  const slots = slotsFor(backdrop);
  const children = props.children;
  const value: ItemMorphContext = { morph, backdrop };
  return (
    <ItemMorphPanel
      morph={morph}
      aria-label={props["aria-label"]}
      class={slots.base({ class: props.class })}
      panelClass={slots.panel({ class: props.panelClass })}
      backdropClass={slots.backdrop()}
      hideBackdrop={props.hideBackdrop}
    >
      {(key: () => Key | null) => (
        <Provider token={ItemMorphContext} value={value}>
          {children(key)}
        </Provider>
      )}
    </ItemMorphPanel>
  );
};

/** Props of the button that closes the panel. */
type ItemMorphCloseProps = ButtonRootProps;

/** A button in the panel that shrinks it back into the item, then runs its own `onPress`. */
const ItemMorphClose = (props: ItemMorphCloseProps): JSX.Element => {
  const context = useContext(ItemMorphContext);
  const morph = context.morph;
  const [local, rest] = splitLive(props, ["onPress", "class"]);
  const onPress = local.onPress;
  return (
    <ButtonRoot
      data-slot="item-morph-close"
      class={
        composeSlotClassName(slotsFor(context.backdrop).close, local.class as string | undefined) as never
      }
      {...(rest as object)}
      onPress={(e) => {
        if (morph) closeItemMorph(morph);
        onPress?.(e);
      }}
    />
  );
};

/** What `useItemMorphPanel()` returns: which item is shown, and the way back. */
interface UseItemMorphPanelReturn {
  /** The morph of the list, `undefined` outside of a panel. */
  morph: ItemMorph | undefined;
  /**
   * The key of the item the panel shows, `null` when there is none. Tracked, so a part of yours follows it.
   */
  key: () => Key | null;
  /** Shrinks the panel back into its item. */
  close: () => void;
}

/** The item that is shown and `close()`, for a part of yours in the panel. */
function useItemMorphPanel(): UseItemMorphPanelReturn {
  const morph = useContext(ItemMorphContext).morph;
  return {
    morph,
    /** The key of the item that is shown. */
    key: () => (morph ? morph.key() : null),
    /** Shrinks the panel back, or does nothing outside of one. */
    close: () => {
      if (morph) closeItemMorph(morph);
    },
  };
}

export { ItemMorphRoot, ItemMorphClose, ItemMorphContext, useItemMorph, useItemMorphPanel };
export type { ItemMorphRootProps, ItemMorphCloseProps, UseItemMorphPanelReturn };
