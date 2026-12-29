import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Icon } from "@rivetjs/kit/icon";
import { ChevronRight } from "lucide";

import { sidebarVariants } from "../../../styles/src/components/sidebar/index.ts";
import { useLayoutContext } from "./context.ts";

const SLOTS = sidebarVariants();

/** The last link of a bar. Links that found no room are copied into its pages when it opens; it is hidden while all of them fit. */
export const MoreLinks = (): JSX.Element => {
  const layout = useLayoutContext("MoreLinks");
  return (
    <li data-slot="more-links" data-shell-item data-shell-more data-empty="" class={SLOTS.menuItem()}>
      <button type="button" data-shell-row aria-expanded="false" class={SLOTS.menuButton()}>
        <span>{layout.label("more")}</span>
        <span aria-hidden="true" data-shell-fade="ends" class={SLOTS.menuIndicator()}>
          <Icon icon={ChevronRight} size={16} />
        </span>
      </button>
      <div data-shell-branch class={SLOTS.branch()}>
        <ul data-shell-more-list class={SLOTS.menuSub()} />
      </div>
    </li>
  );
};
