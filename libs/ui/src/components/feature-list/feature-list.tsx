import type { IconNode } from "@rivetjs/kit/icon";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import type { FeatureListVariants } from "../../../styles/src/components/feature-list/index.ts";
import { featureListVariants } from "../../../styles/src/components/feature-list/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = featureListVariants();

/** Props of the list, which also colors the icons of all lines. */
interface FeatureListRootProps
  extends Omit<JSX.IntrinsicElements["ul"], "class" | "color">, FeatureListVariants {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** A list of short lines with an icon in front, such as what a plan includes. */
const FeatureListRoot = (props: FeatureListRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color"]);
  return (
    <ul
      class={featureListVariants({ color: local.color }).base({ class: local.class })}
      data-slot="feature-list"
      {...rest}
    >
      {local.children}
    </ul>
  );
};

/** Props of one line with its icon. */
interface FeatureListItemProps extends Omit<JSX.IntrinsicElements["li"], "class"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** The text of the line, such as "Unlimited projects". */
  children?: Content;
  /** The icon in front of the text, from lucide. Screen readers skip it. @default Check */
  icon?: IconNode;
}

/** One line of the list. The icon stays at the first line when the text wraps. */
const FeatureListItem = (props: FeatureListItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "icon"]);
  return (
    <li class={composeSlotClassName(SLOTS.item, local.class)} data-slot="feature-list-item" {...rest}>
      <Icon icon={local.icon ?? Check} size={16} class={SLOTS.icon()} />
      <span class={SLOTS.label()} data-slot="feature-list-label">
        {local.children}
      </span>
    </li>
  );
};

export { FeatureListRoot, FeatureListItem };
export type { FeatureListRootProps, FeatureListItemProps };
