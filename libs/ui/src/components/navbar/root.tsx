import type { Signal } from "@rivetjs/reactivity";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import type { StyleProp } from "../../utils/part-props.ts";
import { AppLayoutContext } from "../app-layout/context.ts";
import type { AppLayoutLabels } from "../app-layout/labels.ts";
import { AppLayoutRoot } from "../app-layout/root.tsx";
import { NavbarStrip } from "./strip.tsx";
import type { NavbarStripProps } from "./strip.tsx";

/** Props of a bar. Those of a bar without an `AppLayout` say so. */
export interface NavbarRootProps extends NavbarStripProps {
  /** Height of the bar and its links. Without an `AppLayout`, which has its own `size`. @default "md" */
  size?: "sm" | "md";
  /** Height of the bar as a CSS length. Without an `AppLayout`. */
  height?: string;
  /** Look of the bar: a hairline below it, or a card. Without an `AppLayout`, which has its own `variant`. @default "plain" */
  variant?: "plain" | "cards";
  /** Signal that says whether the links lie open on a phone. Without an `AppLayout`. */
  menuOpen?: Signal<boolean>;
  /** Goes to a link inside without loading the document, for routers other than ours. Without an `AppLayout`. */
  navigate?: (href: string, options: unknown) => void;
  /** Turns a path of your router into the address of the link. Without an `AppLayout`. */
  useHref?: (href: string) => string;
  /** Replaces our English words, all of them or some. Without an `AppLayout`. */
  labels?: Partial<AppLayoutLabels>;
}

/** What a bar without an `AppLayout` hands to the root it brings along. */
const FOR_ROOT = ["height", "labels", "menuOpen", "navigate", "size", "useHref", "variant"] as const;

/** Writes the height of the bar where the root reads it. */
const heightStyle = (height: string | undefined): StyleProp => (height ? { "--shell-bar": height } : {});

/** A bar with a root of its own, for a site that has no menu at the side. */
const LoneNavbar = (props: NavbarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, FOR_ROOT);
  return (
    <AppLayoutRoot
      data-slot="navbar-root"
      data-lone={rest.position ?? "sticky"}
      links="top"
      collapsible="none"
      toggleShortcut={false}
      size={local.size}
      variant={local.variant}
      labels={local.labels}
      navigate={local.navigate}
      useHref={local.useHref}
      phoneOpen={local.menuOpen}
      style={heightStyle(local.height)}
    >
      <NavbarStrip {...rest} />
    </AppLayoutRoot>
  );
};

/** The bar at the top: of an `AppLayout`, or alone with links that become a panel on a phone. */
export const NavbarRoot = (props: NavbarRootProps): JSX.Element =>
  useContext(AppLayoutContext) ? <NavbarStrip {...props} /> : <LoneNavbar {...props} />;
