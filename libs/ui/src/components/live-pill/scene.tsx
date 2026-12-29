import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { livePillVariants } from "../../../styles/src/components/live-pill/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { pillOf } from "./context.ts";

const SLOTS = livePillVariants();

/** What an app passes to `LivePill.Scene`: its name, its words, and what a press on it does. */
export interface LivePillSceneProps extends Omit<PartProps<"div">, "onProgress"> {
  /** Name of the scene. Several names separated by spaces: the shape looks the same in all of them. */
  name: string;
  /** What this scene says, in a few words: "Call with Maya, connected". Read out when it comes in, and the name of the group. */
  label?: string;
  /** The scene is a button that goes to this scene. */
  to?: string;
  /** The scene is a link: `to` a scene is not used then. */
  href?: string;
  /** The scene is a button. With `preventDefault()` it goes nowhere. */
  onPress?: (event: MouseEvent) => void;
  /** Name of that button: "Show call controls". @default label */
  pressLabel?: string;
}

/** One look of a part, laid out as it stands at rest. */
export const LivePillScene = (props: LivePillSceneProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "href",
    "label",
    "name",
    "onPress",
    "pressLabel",
    "to",
  ]);
  const pill = pillOf("LivePill.Scene");
  // Only for the first picture: from then on the cdk writes `hidden`.
  const isShown = untrack(() => local.name.split(" ").includes(pill.scene()));

  /** Tells the app about the press, then goes to the scene in `to`. */
  const press = (event: MouseEvent): void => {
    local.onPress?.(event);
    if (!event.defaultPrevented && local.to !== undefined) pill.go(local.to);
  };
  /** Whether a press on the scene does something here. A link does it by itself. */
  const isButton = (): boolean =>
    local.href === undefined && (local.to !== undefined || local.onPress !== undefined);
  return (
    <div
      role="group"
      aria-label={local.label}
      data-slot="live-pill-scene"
      {...rest}
      class={composeSlotClassName(SLOTS.scene, local.class)}
      data-scene-name={local.name}
      data-scene-label={local.label}
      hidden={!isShown}
    >
      {/* Over the whole scene, below its content: buttons in there are not nested in a button. */}
      {local.href !== undefined && (
        <a
          href={local.href}
          class={SLOTS.press()}
          data-slot="live-pill-press"
          data-scene-press=""
          draggable={false}
          aria-label={local.pressLabel ?? local.label}
          onClick={(event) => local.onPress?.(event)}
        />
      )}
      {isButton() && (
        <button
          type="button"
          class={SLOTS.press()}
          data-slot="live-pill-press"
          data-scene-press=""
          aria-label={local.pressLabel ?? local.label}
          onClick={press}
        />
      )}
      {local.children}
    </div>
  );
};

/** What an app passes to `LivePill.Item`: its name, the rest goes to the element. */
export interface LivePillItemProps extends Omit<PartProps<"div">, "onProgress"> {
  /** The same name in two scenes is one thing: it travels, and turns into what the other scene shows under that name. */
  name: string;
}

/** Something in a scene that travels to the same name in the next one. */
export const LivePillItem = (props: LivePillItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "name"]);
  return (
    <div
      data-slot="live-pill-item"
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      data-scene-item={local.name}
    >
      {local.children}
    </div>
  );
};
