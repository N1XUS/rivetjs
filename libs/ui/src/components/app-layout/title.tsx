import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronRight } from "lucide";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";

const SLOTS = appLayoutVariants();

/** Props of the name of the page in the bar. */
export interface AppLayoutTitleProps extends PartProps<"span"> {
  /** `scroll` lets the name rise into the bar once the heading of the page is gone. @default "scroll" */
  show?: "scroll" | "always";
}

/**
 * The name of the page in the bar, with an arrow after the name of the app once no open menu stands between them. On a phone it takes the place of
 * that name, beside the logo. It repeats the heading, so screen readers
 * skip it while it waits for a scroll.
 */
export const AppLayoutTitle = (props: AppLayoutTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "show"]);
  return (
    <span
      data-slot="app-layout-title"
      aria-hidden={local.show === "always" ? undefined : "true"}
      {...rest}
      data-shell-title={local.show ?? "scroll"}
      data-show={local.show ?? "scroll"}
      class={composeSlotClassName(SLOTS.title, local.class)}
    >
      <span class={SLOTS.titleText()}>
        <Icon icon={ChevronRight} size={16} class={SLOTS.titleIcon()} />
        <b class={SLOTS.titleName()}>{local.children}</b>
      </span>
    </span>
  );
};
