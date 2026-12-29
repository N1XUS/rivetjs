import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { FileText } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import type { ArtifactCardDivProps } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Icon, title and description in one row. They travel together from the card to the top of the page. */
export const ArtifactCardHead = (props: ArtifactCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  useCard("ArtifactCard.Head");
  return (
    <div
      data-slot="artifact-card-head"
      {...rest}
      class={composeSlotClassName(SLOTS.head, local.class)}
      data-artifact-head=""
    >
      {local.children ?? (
        <>
          <ArtifactCardIcon />
          <span>
            <ArtifactCardTitle />
            <ArtifactCardDescription />
          </span>
        </>
      )}
    </div>
  );
};

/** The icon before the title, a sheet of paper unless the app gives another one. */
export const ArtifactCardIcon = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { icon } = useCard("ArtifactCard.Icon");
  return (
    <span
      aria-hidden="true"
      data-slot="artifact-card-icon"
      {...rest}
      class={composeSlotClassName(SLOTS.icon, local.class)}
    >
      {local.children ?? icon() ?? <Icon icon={FileText} size={20} />}
    </span>
  );
};

/** The name of the document, which also names the open page for screen readers. */
export const ArtifactCardTitle = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { title, titleId } = useCard("ArtifactCard.Title");
  return (
    <span
      data-slot="artifact-card-title"
      {...rest}
      id={titleId}
      class={composeSlotClassName(SLOTS.title, local.class)}
    >
      {local.children ?? title()}
    </span>
  );
};

/** The line under the title that says what kind of document it is. */
export const ArtifactCardDescription = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { description } = useCard("ArtifactCard.Description");
  return (
    <span
      data-slot="artifact-card-description"
      {...rest}
      class={composeSlotClassName(SLOTS.description, local.class)}
    >
      {local.children ?? description()}
    </span>
  );
};
