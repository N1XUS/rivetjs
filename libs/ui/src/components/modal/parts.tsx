// Ported from HeroUI v3.2.6 packages/react/src/components/modal/modal.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Heading } from "@rivetjs/cdk/heading";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { withLabel } from "../../utils/with-label.tsx";
import { CloseButton } from "../close-button/index.ts";
import { ModalContext, slotsOf } from "./context.ts";
import type {
  ModalBodyProps,
  ModalCloseTriggerProps,
  ModalFooterProps,
  ModalHeaderProps,
  ModalHeadingProps,
  ModalIconProps,
  ModalPartDivProps,
} from "./props.ts";

// @rivet-class-resolvers slotsOf

/** The block at the top. A plain text in it becomes the heading. */
export const ModalHeader = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ModalHeaderProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ModalPartDivProps, ["children", "class"]);
  const context = useContext(ModalContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.header, local.class)}
      data-slot="modal-header"
      {...rest}
    >
      {withLabel(local.children, ModalHeading)}
    </dom.div>
  );
};

/** The block between header and footer. With `scroll="inside"` it is the one that scrolls. */
export const ModalBody = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ModalBodyProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ModalPartDivProps, ["children", "class"]);
  const context = useContext(ModalContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.body, local.class)}
      data-slot="modal-body"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The block at the bottom, where the buttons stand. */
export const ModalFooter = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ModalFooterProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ModalPartDivProps, ["children", "class"]);
  const context = useContext(ModalContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.footer, local.class)}
      data-slot="modal-footer"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The round field for an icon in the header. */
export const ModalIcon = <E extends keyof JSX.IntrinsicElements = "div">(
  props: ModalIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as ModalPartDivProps, ["children", "class"]);
  const context = useContext(ModalContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.icon, local.class)}
      data-slot="modal-icon"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The heading, which also names the dialog for screen readers. */
export const ModalHeading = (props: ModalHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ModalContext);
  return (
    <Heading
      class={composeSlotClassName(slotsOf(context)?.heading, local.class as string | undefined)}
      data-slot="modal-heading"
      slot="title"
      {...rest}
    >
      {local.children}
    </Heading>
  );
};

/** The button that closes the modal, a cross unless you give it children. */
export const ModalCloseTrigger = (props: ModalCloseTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(ModalContext);
  /** Our classes, in a function of this file: the build cannot see that an imported one takes no class. */
  const slots = () => slotsOf(context);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots()?.closeTrigger()) as string;
  const cls = hasLiveProp(local, ["class"]) ? (state: unknown) => renderClass(classOf(), state) : classOf();
  return <CloseButton class={cls as never} data-slot="modal-close-trigger" slot="close" {...rest} />;
};
