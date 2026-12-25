// ZoomTile: a picture or a chart that lifts off the page under two fingers and drops back into its place.
// Spec: docs/design/specs/2026-12-24-small-components-design.md.
// - Behaviour is `attachZoomTile` of `@rivetjs/cdk/zoom-tile`: it moves the content itself above the page, so a chart, a canvas or a
//   video stays alive and `children(isNear)` can show more while it is big.
// - The server renders the content and a button over it. Nothing runs before the first press.
import { attachZoomTile } from "@rivetjs/cdk/zoom-tile";
import type { ZoomTileController } from "@rivetjs/cdk/zoom-tile";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { zoomTileVariants } from "../../../styles/src/components/zoom-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";

const SLOTS = zoomTileVariants();

/* -------------------------------------------------------------------------------------------------
 * ZoomTile Root
 * -----------------------------------------------------------------------------------------------*/
interface ZoomTileRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /**
   * A picture, a chart. As a function it gets an accessor that is `true` while the content is big enough for small print: show more
   * then.
   */
  children?: Content | ((isNear: () => boolean) => Content);
  class?: string;
  /** What the button over the content does: "Zoom the chart". */
  label: string;
  isDisabled?: boolean;
  /** How far two fingers can zoom. @default 4 */
  maxScale?: number;
  /** It stays big after a double tap or a key, and it went back. */
  onOpenChange?: (isOpen: boolean) => void;
}

const ZoomTileRoot = (props: ZoomTileRootProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "label", "maxScale", "onOpenChange"]);
  const root = createRef<HTMLDivElement>();
  const isNear = signal(false);
  const isOpen = signal(false);
  let zoom: ZoomTileController | undefined;
  const attach = (): ZoomTileController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (zoom ??= attachZoomTile(element, {
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get maxScale() {
          return untrack(() => local.maxScale);
        },
        onNearChange: (next) => isNear.set(next),
        onOpenChange(next) {
          isOpen.set(next);
          local.onOpenChange?.(next);
        },
        layerClass: SLOTS.layer(),
        backdropClass: SLOTS.backdrop(),
      }));
    });
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => zoom?.destroy());

  return (
    <div {...rest} ref={root} class={composeSlotClassName(SLOTS.base, local.class)} data-slot="zoom-tile" data-zoom-tile="">
      <div class={SLOTS.content()} data-slot="zoom-tile-content" data-zoom-content="">
        {renderChildren(local.children, isNear)}
      </div>
      <button
        type="button"
        class={SLOTS.handle()}
        aria-label={local.label}
        aria-expanded={isOpen() ? "true" : "false"}
        data-slot="zoom-tile-handle"
        data-zoom-handle=""
        disabled={local.isDisabled}
        onPointerDown={(event) => attach()?.press(event)}
        onClick={(event) => attach()?.click(event)}
      />
    </div>
  );
};

export { ZoomTileRoot };
export type { ZoomTileRootProps };
