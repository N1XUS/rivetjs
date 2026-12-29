import { AppLayoutPage, AppLayoutStatus, AppLayoutToolbar } from "./page.tsx";
import type { AppLayoutPageProps, AppLayoutRowProps } from "./page.tsx";
import { AppLayoutRoot } from "./root.tsx";
import type { AppLayoutRootProps } from "./root.tsx";
import { AppLayoutTitle } from "./title.tsx";
import type { AppLayoutTitleProps } from "./title.tsx";

/** The frame of an app: a bar, a menu, the page and a panel on the other side, which move as one. */
export const AppLayout = Object.assign(AppLayoutRoot, {
  Root: AppLayoutRoot,
  Page: AppLayoutPage,
  Status: AppLayoutStatus,
  Title: AppLayoutTitle,
  Toolbar: AppLayoutToolbar,
});

/** Types of the props of each part. */
export type AppLayout = {
  /** Props of the frame. */
  Props: AppLayoutRootProps;
  /** Props of the frame. */
  RootProps: AppLayoutRootProps;
  /** Props of the page. */
  PageProps: AppLayoutPageProps;
  /** Props of the row at the foot of the page. */
  StatusProps: AppLayoutRowProps;
  /** Props of the name of the page in the bar. */
  TitleProps: AppLayoutTitleProps;
  /** Props of the row at the head of the page. */
  ToolbarProps: AppLayoutRowProps;
};

export { AppLayoutPage, AppLayoutRoot, AppLayoutStatus, AppLayoutTitle, AppLayoutToolbar };
export { useAppLayout } from "./context.ts";
export type { AppLayoutControls } from "./context.ts";
export { rememberedLayout } from "./cookies.ts";
export type { RememberedLayout } from "./cookies.ts";
export { rememberedLayoutScript } from "./remembered-script.ts";
export type { RowNameProps } from "./row-names.ts";
export type { AppLayoutLabels } from "./labels.ts";
export type { AppLayoutPageProps, AppLayoutRootProps, AppLayoutRowProps, AppLayoutTitleProps };
