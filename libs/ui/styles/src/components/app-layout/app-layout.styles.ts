import "../../../out/app-layout.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const appLayoutVariants = tv({
  slots: {
    aside: "app-layout__aside",
    asideGround: "app-layout__aside-ground",
    asideInner: "app-layout__aside-inner",
    base: "app-layout",
    dim: "app-layout__dim",
    edge: "app-layout__edge",
    flyout: "app-layout__flyout",
    flyoutName: "app-layout__flyout-name",
    menuGround: "app-layout__menu-ground",
    page: "app-layout__page",
    pageGround: "app-layout__page-ground",
    rim: "app-layout__rim",
    scrollbar: "app-layout__scrollbar",
    status: "app-layout__status",
    title: "app-layout__title",
    titleText: "app-layout__title-text",
    titleIcon: "app-layout__title-icon",
    titleName: "app-layout__title-name",
    toolbar: "app-layout__toolbar",
    trigger: "app-layout__trigger",
    triggerIcon: "app-layout__trigger-icon",
  },
});

export type AppLayoutVariants = VariantProps<typeof appLayoutVariants>;
