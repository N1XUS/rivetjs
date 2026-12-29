import { sharedLetters } from "@rivetjs/cdk/text-transition";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { useHomeContext } from "./context.ts";
import type { HomePlanState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `HomePlan.Title`, which says where you are. */
export interface HomePlanTitleProps extends ElementProps<"div"> {
  /** What stands in the title. @default the name of the room, the floor or the whole house, and a line below it */
  children?: PartChildren<HomePlanState>;
}

/** Where you are. In an open room it makes way for the button that leads back. */
export const HomePlanTitle = (props: HomePlanTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { home, labels } = useHomeContext("HomePlan.Title");
  /** The room, the floor or the whole house. */
  const name = (): string | undefined =>
    home.room()?.name ?? (home.isWhole() ? labels().whole : home.floor()?.name);
  /** The floor of an open room, unless both have one name; otherwise what is on. */
  const note = (): string | undefined => {
    if (home.isWhole()) return home.floorTextOf();
    const floor = home.floor();
    const room = home.room();
    return room && room.name !== floor?.name ? floor?.name : home.floorTextOf(floor?.id);
  };
  return (
    <div
      data-slot="home-plan-title"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.title, local.class)}
    >
      {local.children === undefined ? (
        <>
          {/* A class as plain text: the build then knows that there is nothing to merge and leaves tailwind-merge (9 KB) out. */}
          <TextSwapRoot animation={sharedLetters} class="home-plan__name">
            {name()}
          </TextSwapRoot>
          <TextSwapRoot animation={sharedLetters} class="home-plan__note">
            {note()}
          </TextSwapRoot>
        </>
      ) : (
        renderChildren(local.children, home)
      )}
    </div>
  );
};
