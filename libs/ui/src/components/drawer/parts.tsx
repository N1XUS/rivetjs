// Ported from HeroUI v3.2.6 packages/react/src/components/drawer/drawer.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Heading } from "@rivetjs/cdk/heading";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { withLabel } from "../../utils/with-label.tsx";
import { CloseButton } from "../close-button/index.ts";
import { DrawerContext, slotsOf } from "./context.ts";
import type {
  DrawerBodyProps,
  DrawerCloseTriggerProps,
  DrawerFooterProps,
  DrawerHandleProps,
  DrawerHeaderProps,
  DrawerHeadingProps,
  DrawerPartDivProps,
} from "./props.ts";

// @rivet-class-resolvers slotsOf

/** The block at the top. A plain text in it becomes the heading. */
export const DrawerHeader = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DrawerHeaderProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DrawerPartDivProps, ["children", "class"]);
  const context = useContext(DrawerContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.header, local.class)}
      data-slot="drawer-header"
      {...rest}
    >
      {withLabel(local.children, DrawerHeading)}
    </dom.div>
  );
};

/** The block between header and footer, the one that scrolls. A finger on it never moves the drawer. */
export const DrawerBody = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DrawerBodyProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DrawerPartDivProps, ["children", "class"]);
  const context = useContext(DrawerContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.body, local.class)}
      data-slot="drawer-body"
      style={{ touchAction: "pan-y" }}
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The block at the bottom, where the buttons stand. */
export const DrawerFooter = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DrawerFooterProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DrawerPartDivProps, ["children", "class"]);
  const context = useContext(DrawerContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.footer, local.class)}
      data-slot="drawer-footer"
      {...rest}
    >
      {local.children}
    </dom.div>
  );
};

/** The heading, which also names the dialog for screen readers. */
export const DrawerHeading = (props: DrawerHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(DrawerContext);
  return (
    <Heading
      class={composeSlotClassName(slotsOf(context)?.heading, local.class as string | undefined)}
      data-slot="drawer-heading"
      slot="title"
      {...rest}
    >
      {local.children}
    </Heading>
  );
};

/** The bar at the edge that shows people that the drawer can be moved. */
export const DrawerHandle = <E extends keyof JSX.IntrinsicElements = "div">(
  props: DrawerHandleProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as DrawerPartDivProps, ["children", "class"]);
  const context = useContext(DrawerContext);
  return (
    <dom.div
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.handle, local.class)}
      data-slot="drawer-handle"
      {...rest}
    >
      <div data-slot="drawer-handle-bar" />
    </dom.div>
  );
};

/** The button that closes the drawer, a cross unless you give it children. */
export const DrawerCloseTrigger = (props: DrawerCloseTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(DrawerContext);
  /** Our classes, in a function of this file: the build cannot see that an imported one takes no class. */
  const slots = () => slotsOf(context);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () => composeTwRenderProps(local.class as never, slots()?.closeTrigger()) as string;
  const cls = hasLiveProp(local, ["class"]) ? (state: unknown) => renderClass(classOf(), state) : classOf();
  return <CloseButton class={cls as never} data-slot="drawer-close-trigger" slot="close" {...rest} />;
};
