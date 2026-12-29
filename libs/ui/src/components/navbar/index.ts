import { NavbarBrand } from "./brand.tsx";
import type { NavbarBrandProps } from "./brand.tsx";
import { NavbarContent, NavbarItem, NavbarLabel, NavbarSeparator, NavbarSpacer } from "./items.tsx";
import type {
  NavbarContentProps,
  NavbarItemProps,
  NavbarLabelProps,
  NavbarSeparatorProps,
  NavbarSpacerProps,
} from "./items.tsx";
import { NavbarRoot } from "./root.tsx";
import type { NavbarRootProps } from "./root.tsx";
import { NavbarTrigger } from "./trigger.tsx";
import type { PanelTriggerProps } from "../app-layout/trigger.tsx";

/** The bar at the top of an app or of a site, with its parts. */
export const Navbar = Object.assign(NavbarRoot, {
  Root: NavbarRoot,
  Brand: NavbarBrand,
  Content: NavbarContent,
  Item: NavbarItem,
  Label: NavbarLabel,
  Separator: NavbarSeparator,
  Spacer: NavbarSpacer,
  Trigger: NavbarTrigger,
});

/** Types of the props of each part. */
export type Navbar = {
  /** Props of the bar. */
  Props: NavbarRootProps;
  /** Props of the bar. */
  RootProps: NavbarRootProps;
  /** Props of the logo and the name. */
  BrandProps: NavbarBrandProps;
  /** Props of the links. */
  ContentProps: NavbarContentProps;
  /** Props of one link. */
  ItemProps: NavbarItemProps;
  /** Props of a line of quiet text. */
  LabelProps: NavbarLabelProps;
  /** Props of the line between two things. */
  SeparatorProps: NavbarSeparatorProps;
  /** Props of the free room. */
  SpacerProps: NavbarSpacerProps;
  /** Props of the button that opens the links of a phone. */
  TriggerProps: PanelTriggerProps;
};

export {
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarLabel,
  NavbarRoot,
  NavbarSeparator,
  NavbarSpacer,
  NavbarTrigger,
};
export { useNavbar } from "./context.ts";
export type { NavbarControls } from "./context.ts";
export type {
  NavbarBrandProps,
  NavbarContentProps,
  NavbarItemProps,
  NavbarLabelProps,
  NavbarRootProps,
  NavbarSeparatorProps,
  NavbarSpacerProps,
  PanelTriggerProps as NavbarTriggerProps,
};
