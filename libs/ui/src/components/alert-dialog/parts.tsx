// Ported from HeroUI v3.2.6 packages/react/src/components/alert-dialog/alert-dialog.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Heading as HeadingPrimitive } from "@rivetjs/cdk/heading";
import type { HeadingProps as HeadingPrimitiveProps } from "@rivetjs/cdk/heading";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide";

import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { CloseButton } from "../close-button/index.ts";
import type { CloseButtonRootProps } from "../close-button/index.ts";
import { AlertDialogContext, slotsOf, variantSlots } from "./context.ts";

// @rivet-class-resolvers slotsOf

/** What the question is about, from a neutral one to a danger. Picks the color and the icon. */
export type AlertDialogStatus = "default" | "accent" | "success" | "warning" | "danger";

/** Props of the block at the top, with the icon and the heading. */
export type AlertDialogHeaderProps = JSX.IntrinsicElements["div"];
/** Props of the block between header and footer, the one that can scroll. */
export type AlertDialogBodyProps = JSX.IntrinsicElements["div"];
/** Props of the block at the bottom, where the buttons stand. */
export type AlertDialogFooterProps = JSX.IntrinsicElements["div"];

/** The block at the top, with the icon and the heading. */
export const AlertDialogHeader = (props: AlertDialogHeaderProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AlertDialogContext);

  return (
    <div
      class={composeSlotClassName(slotsOf(context)?.header, local.class as string | undefined)}
      data-slot="alert-dialog-header"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the heading, which also names the dialog for screen readers. */
export type AlertDialogHeadingProps = HeadingPrimitiveProps & {};

/** The heading with the question, which also names the dialog for screen readers. */
export const AlertDialogHeading = (props: AlertDialogHeadingProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AlertDialogContext);

  return (
    <HeadingPrimitive
      class={composeSlotClassName(slotsOf(context)?.heading, local.class as string | undefined)}
      data-slot="alert-dialog-heading"
      slot="title"
      {...rest}
    >
      {local.children}
    </HeadingPrimitive>
  );
};

/** The block between header and footer, which says what will happen. */
export const AlertDialogBody = (props: AlertDialogBodyProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AlertDialogContext);

  return (
    <div
      class={composeSlotClassName(slotsOf(context)?.body, local.class as string | undefined)}
      data-slot="alert-dialog-body"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** The block at the bottom, where the buttons stand. */
export const AlertDialogFooter = (props: AlertDialogFooterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(AlertDialogContext);

  return (
    <div
      class={composeSlotClassName(slotsOf(context)?.footer, local.class as string | undefined)}
      data-slot="alert-dialog-footer"
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the round field for an icon in the header. */
export interface AlertDialogIconProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** An icon of yours in place of ours. @default the icon of the status */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What the question is about. Picks the color of the field and the icon in it. @default "danger" */
  status?: AlertDialogStatus;
}

/** Props of the icon that is drawn as a `div`, the default. */
export type AlertDialogIconDivProps = AlertDialogIconProps &
  Omit<JSX.IntrinsicElements["div"], keyof AlertDialogIconProps>;

/** The round field with an icon in the header. Without children it is the one of the status. */
export const AlertDialogIcon = <E extends keyof JSX.IntrinsicElements = "div">(
  props: AlertDialogIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AlertDialogIconDivProps, ["children", "class", "status"]);
  /** The status of the icon, `danger` when nothing is given. */
  const status = () => local.status ?? "danger";

  /** The icon of the status, read where it is drawn so that a new status changes it. */
  const getDefaultIcon = () => {
    switch (status()) {
      case "default":
        return <Icon icon={Info} data-slot="alert-dialog-default-icon" />;
      case "accent":
        return <Icon icon={Info} data-slot="alert-dialog-default-icon" />;
      case "success":
        return <Icon icon={CircleCheck} data-slot="alert-dialog-default-icon" />;
      case "warning":
        return <Icon icon={TriangleAlert} data-slot="alert-dialog-default-icon" />;
      case "danger":
        return <Icon icon={CircleAlert} data-slot="alert-dialog-default-icon" />;
      default:
        return <Icon icon={CircleAlert} data-slot="alert-dialog-default-icon" />;
    }
  };

  return (
    <dom.div
      class={variantSlots({ status: status() }).icon({ class: local.class })}
      data-slot="alert-dialog-icon"
      {...rest}
    >
      {local.children ?? getDefaultIcon()}
    </dom.div>
  );
};

/**
 * Our class for the button that closes. A function of this file: through the imported one the build cannot
 * see that no class of an app goes in, and would load tailwind-merge.
 */
const closeTriggerClass = (context: AlertDialogContext): string | undefined =>
  slotsOf(context)?.closeTrigger();

/** Props of the button that closes the dialog. */
export type AlertDialogCloseTriggerProps = CloseButtonRootProps;

/** The button in the corner that closes the dialog, a cross unless you give it children. */
export const AlertDialogCloseTrigger = (props: AlertDialogCloseTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(AlertDialogContext);
  /** Our class and the one of the app, which may depend on the state of the button. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, closeTriggerClass(context)) as string | ((v: never) => string);
  const cls = hasLiveProp(local, ["class"]) ? (values: never) => renderClass(classOf(), values) : classOf();

  return <CloseButton class={cls as never} data-slot="alert-dialog-close-trigger" slot="close" {...rest} />;
};
