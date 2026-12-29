import { untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { navbarVariants } from "../../../styles/src/components/navbar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "../app-layout/context.ts";
import { Ground } from "../app-layout/ground.tsx";
import { watchFirstScroll } from "./first-scroll.ts";

const SLOTS = navbarVariants();

/** What a bar takes wherever it stands. */
export interface NavbarStripProps extends ElementProps<"header"> {
  /**
   * What the bar does while the page scrolls: it stays, it follows the finger out and in again, it comes off the edge as a card, or it
   * starts as a card and docks. @default "stay"
   */
  whenScrolled?: "stay" | "hide" | "float" | "dock";
  /** Whether the bar keeps its place at the top while the page scrolls. @default "sticky" */
  position?: "sticky" | "static";
  /** Widest the row of the bar gets; it then stands in the middle. @default "full" */
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
  /** The trigger, the brand, the links, a spacer and your own buttons, in the order you like. */
  children?: Content;
}

/** The bar itself with the ground under it. */
export const NavbarStrip = (props: NavbarStripProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "maxWidth", "position", "whenScrolled"]);
  const layout = useLayoutContext("Navbar");
  // Scrolling the page is nobody's event, so a bar that answers to it listens from the first quiet moment on.
  if (untrack(() => local.whenScrolled ?? "stay") !== "stay")
    clientEffect(() => watchFirstScroll(layout.wake), { when: "idle" });
  return (
    <>
      <div
        aria-hidden="true"
        data-shell-strip-ground
        data-shell-follow="y"
        data-when-scrolled={local.whenScrolled ?? "stay"}
        data-position={local.position ?? "sticky"}
        data-max-width={local.maxWidth ?? "full"}
        class={SLOTS.under()}
      >
        <Ground class={SLOTS.ground()} />
      </div>
      <header
        data-slot="navbar"
        {...rest}
        data-shell-strip
        data-shell-follow="y"
        data-when-scrolled={local.whenScrolled ?? "stay"}
        data-position={local.position ?? "sticky"}
        data-max-width={local.maxWidth ?? "full"}
        class={composeSlotClassName(SLOTS.base, local.class)}
      >
        {local.children}
      </header>
    </>
  );
};
