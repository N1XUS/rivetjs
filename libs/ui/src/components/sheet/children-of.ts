import type { ModalRenderProps } from "@rivetjs/cdk/modal";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

/** What stands in a layer. A function of the app gets the state of the layer, once. */
export const childrenOf = (children: unknown, layer: ModalRenderProps): Content =>
  typeof children === "function" && !isSlot(children)
    ? (children as (layer: ModalRenderProps) => Content)(layer)
    : (children as Content);
