import { Button } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Maximize2 } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CloseButtonRoot } from "../close-button/close-button.tsx";
import type { CloseButtonRootProps } from "../close-button/close-button.tsx";
import { useCard } from "./context.ts";
import type { ArtifactCardDivProps } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** The button that opens the page. It covers the whole card, its icon stands at the end. */
export const ArtifactCardOpen = (props: {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** An icon of yours in place of the two arrows. */
  children?: Content;
}): JSX.Element => {
  const { card, title, labels } = useCard("ArtifactCard.Open");
  return (
    <Button
      class={composeSlotClassName(SLOTS.open, props.class)}
      aria-label={labels().open(title())}
      data-slot="artifact-card-open"
      {...{ "data-artifact-open": "" }}
      onPress={card.open}
    >
      {props.children ?? <Icon icon={Maximize2} size={16} />}
    </Button>
  );
};

/**
 * The row of buttons beside the title while the page is open. Without children it holds
 * `ArtifactCard.Close`.
 */
export const ArtifactCardActions = (props: ArtifactCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  useCard("ArtifactCard.Actions");
  return (
    <div
      data-slot="artifact-card-actions"
      {...rest}
      class={composeSlotClassName(SLOTS.actions, local.class)}
      data-artifact-actions=""
    >
      {local.children ?? <ArtifactCardClose />}
    </div>
  );
};

/** The button that lets the page go back into its card, a cross unless you give it children. */
export const ArtifactCardClose = (props: Omit<CloseButtonRootProps, "onPress">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { card, labels } = useCard("ArtifactCard.Close");
  return (
    <CloseButtonRoot
      aria-label={labels().close}
      {...rest}
      class={composeSlotClassName(SLOTS.close, local.class as string | undefined)}
      {...{ "data-artifact-close": "" }}
      onPress={card.close}
    />
  );
};

/**
 * The page under the title, which scrolls. It is there from the first press until the page has closed, and
 * its direct children come in one after the other.
 */
export const ArtifactCardBody = (props: ArtifactCardDivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { isShown } = useCard("ArtifactCard.Body");
  return (
    <>
      {isShown() ? (
        <div
          data-slot="artifact-card-body"
          {...rest}
          class={composeSlotClassName(SLOTS.body, local.class)}
          data-artifact-body=""
        >
          {local.children}
        </div>
      ) : null}
    </>
  );
};
