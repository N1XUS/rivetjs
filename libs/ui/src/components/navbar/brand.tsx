import { Link } from "@rivetjs/cdk/link";
import type { LinkProps } from "@rivetjs/cdk/link";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { navbarVariants } from "../../../styles/src/components/navbar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = navbarVariants();

/** Props of the brand in the bar. */
export interface NavbarBrandProps extends PartProps<"span"> {
  /** Address of the start page. Without it the brand is no link, and may hold a button of yours. */
  href?: string;
  /** Whether the name stands beside the logo all the time, or only while the menu is open. @default "always" */
  name?: "always" | "open";
  /** The logo first, then the name in a `span`. */
  children?: Content;
}

/** Props of the link around the logo and the name. */
type BrandLinkProps = Pick<LinkProps, "href" | "children">;

/** The link to the start page. */
const BrandLink = (props: BrandLinkProps): JSX.Element => (
  <Link data-slot="navbar-brand-link" href={props.href} class={SLOTS.brandLink()}>
    {props.children}
  </Link>
);

/** The logo and the name; it holds the room above the menu, so that the page and what stands over it begin on one line. */
export const NavbarBrand = (props: NavbarBrandProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "href", "name"]);
  return (
    <span
      data-slot="navbar-brand"
      {...rest}
      data-shell-corner="menu"
      data-name={local.name ?? "always"}
      class={composeSlotClassName(SLOTS.brand, local.class)}
    >
      {local.href === undefined ? local.children : <BrandLink href={local.href}>{local.children}</BrandLink>}
    </span>
  );
};
