import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { navbarVariants } from "../../../styles/src/components/navbar/index.ts";
import { PanelTrigger } from "../app-layout/trigger.tsx";
import type { PanelTriggerProps } from "../app-layout/trigger.tsx";
import { useNavbar } from "./context.ts";

const SLOTS = navbarVariants();

/** Two lines that turn into a cross while the links are open. */
const Burger = (): JSX.Element => {
  const { isMenuOpen } = useNavbar();
  return (
    <span aria-hidden="true" class={SLOTS.burger()} data-open={isMenuOpen() ? "true" : undefined}>
      <span />
    </span>
  );
};

/** Opens and shuts the links of a bar on a phone; a window has no need of it and does not show it. */
export const NavbarTrigger = (props: PanelTriggerProps): JSX.Element => (
  <PanelTrigger {...props} panel="menu">
    {props.children ?? <Burger />}
  </PanelTrigger>
);
