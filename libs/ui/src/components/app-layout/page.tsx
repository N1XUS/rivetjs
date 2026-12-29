import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { Ground } from "./ground.tsx";

const SLOTS = appLayoutVariants();

/** The page itself, the one part that changes from address to address. */
export interface AppLayoutPageProps extends PartProps<"main"> {
  /**
   * Whether new content arrives from the side its row in the menu lies on. Turn it off when the app moves its pages itself.
   * @default true
   */
  isAnimated?: boolean;
}

/** Shows the page. Rows over and under it are `AppLayout.Toolbar` and `AppLayout.Status`. */
export const AppLayoutPage = (props: AppLayoutPageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isAnimated"]);
  return (
    <>
      <Ground class={SLOTS.pageGround()} follow="y" />
      <main
        data-slot="app-layout-page"
        tabIndex={-1}
        {...rest}
        data-shell-page={local.isAnimated === false ? "still" : ""}
        data-shell-follow="x y"
        class={composeSlotClassName(SLOTS.page, local.class)}
      />
    </>
  );
};

/** What stands around the page: a row of tools, or a line of facts. */
export type AppLayoutRowProps = PartProps<"div">;

/** A row of tools above the page, which stays while the page scrolls. */
export const AppLayoutToolbar = (props: AppLayoutRowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div data-slot="app-layout-toolbar" {...rest} class={composeSlotClassName(SLOTS.toolbar, local.class)} />
  );
};

/** A line of facts below the page, which stays while the page scrolls. */
export const AppLayoutStatus = (props: AppLayoutRowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <div data-slot="app-layout-status" {...rest} class={composeSlotClassName(SLOTS.status, local.class)} />
  );
};
