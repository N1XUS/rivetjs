import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { bindRef, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CameraOff } from "lucide";

import { cameraTileVariants } from "../../../styles/src/components/camera-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useTile } from "./context.ts";
import { createHiddenStyle } from "./driven-style.ts";
import type { CameraTilePartState } from "./types.ts";

const SLOTS = cameraTileVariants();

/** Props of the lid over the picture. */
export interface CameraTileLidProps extends ElementProps<"div"> {
  /** What stands on the closed lid. @default a crossed out camera and since when */
  children?: PartChildren<CameraTilePartState>;
}

/** Closes over the picture, out of the button that covers. */
export const CameraTileLid = (props: CameraTileLidProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { camera, cover, lidText } = useTile("CameraTile.Lid");
  const element = createRef<HTMLDivElement>();
  const isClosed = untrack(cover.isLidDown);
  const style = createHiddenStyle(element, () => local.style, isClosed ? "visible" : "hidden");
  /** Draws the crossed out camera with the words below it. */
  const defaultChildren = (): Content => (
    <>
      <Icon icon={CameraOff} />
      <TextSwapRoot animation="status">{lidText()}</TextSwapRoot>
    </>
  );
  return (
    <div
      {...rest}
      ref={(node) => {
        bindRef(node, element as never);
        bindRef(node, local.ref as never);
      }}
      aria-hidden={camera.isCovered() ? undefined : "true"}
      class={composeSlotClassName(SLOTS.lid, local.class)}
      data-camera-lid=""
      style={style()}
    >
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...camera, defaultChildren })}
    </div>
  );
};
