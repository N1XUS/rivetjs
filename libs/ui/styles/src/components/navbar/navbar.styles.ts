import "../../../out/morph-icon.css";
import "../../../out/chip.css";
import "../../../out/sidebar.css";
import "../../../out/app-layout.css";
import "../../../out/navbar.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const navbarVariants = tv({
  slots: {
    base: "navbar",
    brand: "navbar__brand",
    brandLink: "navbar__brand-link",
    burger: "morph-burger",
    content: "navbar__content",
    ground: "navbar__ground",
    label: "navbar__label",
    links: "navbar__links",
    linksInner: "navbar__links-inner",
    separator: "navbar__separator",
    spacer: "navbar__spacer",
    under: "navbar__under",
  },
});

export type NavbarVariants = VariantProps<typeof navbarVariants>;
