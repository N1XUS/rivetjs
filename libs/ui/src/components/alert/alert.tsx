// Ported from HeroUI v3.2.6 packages/react/src/components/alert/alert.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Icon } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide";

import type { AlertVariants } from "../../../styles/src/components/alert/index.ts";
import { alertVariants } from "../../../styles/src/components/alert/index.ts";
import type { SurfaceVariants } from "../../../styles/src/components/surface/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { SurfaceContext } from "../surface/index.ts";

/** What the alert shares with its parts. Empty for parts that stand outside of an `Alert`. */
interface AlertContext {
  /** What the message is about, which picks the color and the icon. */
  status?: "default" | "accent" | "success" | "warning" | "danger";
}

/** Connects the alert with the parts inside. */
const AlertContext = createContext<AlertContext>({});

/** The functions that give the class of each part. */
type AlertSlots = ReturnType<typeof alertVariants>;
/** What a message is about, from a neutral note to a danger. */
type AlertStatus = NonNullable<AlertVariants["status"]>;

const SLOTS: Partial<Record<AlertStatus, AlertSlots>> = {};
/** The classes of all parts for one status, made once. */
const slotsFor = (status: AlertStatus): AlertSlots => (SLOTS[status] ??= alertVariants({ status }));

/**
 * The classes for a part, `undefined` outside of an `Alert`. Read in the class of the part, so that a new
 * status reaches it.
 */
const slotsOf = (context: AlertContext): AlertSlots | undefined => {
  const status = context.status;
  return status === undefined ? undefined : slotsFor(status);
};

/** Tells the components inside that they stand on a plain surface. */
const DEFAULT_SURFACE_CONTEXT = { variant: "default" as SurfaceVariants["variant"] };

/** Props of the alert, the box around icon and message. */
interface AlertRootProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<E, undefined> {
  /** The parts of the alert: `Alert.Indicator`, `Alert.Content` and buttons of yours. */
  children: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /**
   * What the message is about: a neutral note, news, a success, a warning or a danger. Picks the color and
   * the icon.
   * @default "default"
   */
  status?: AlertVariants["status"];
}

/** Props of the alert that is drawn as a `div`, the default. */
type AlertRootDivProps = AlertRootProps & Omit<JSX.IntrinsicElements["div"], keyof AlertRootProps>;

/** A message with an icon, colored by what it is about. */
const AlertRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: AlertRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AlertRootDivProps, ["children", "class", "status"]);
  const contextValue: AlertContext = {
    get status() {
      return local.status === undefined ? "default" : local.status;
    },
  };

  /** The box itself, made inside of the providers so that its parts find the context. */
  const content = () => (
    <dom.div
      class={slotsFor(contextValue.status!).base({ class: local.class })}
      data-slot="alert-root"
      {...rest}
    >
      {local.children}
    </dom.div>
  );

  return (
    <Provider token={AlertContext} value={contextValue}>
      <Provider token={SurfaceContext} value={DEFAULT_SURFACE_CONTEXT}>
        {content()}
      </Provider>
    </Provider>
  );
};

/** Props of the place for the icon in front of the message. */
interface AlertIndicatorProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** An icon or a `Spinner` of yours. @default the icon of the status */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the indicator that is drawn as a `div`, the default. */
type AlertIndicatorDivProps = AlertIndicatorProps &
  Omit<JSX.IntrinsicElements["div"], keyof AlertIndicatorProps>;

/** The icon in front of the message. Without children it is the one of the status. */
const AlertIndicator = <E extends keyof JSX.IntrinsicElements = "div">(
  props: AlertIndicatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AlertIndicatorDivProps, ["children", "class"]);
  const context = useContext(AlertContext);

  /** The icon of the status, read where it is drawn so that a new status changes it. */
  const getDefaultIcon = () => {
    switch (context.status) {
      case "success":
        return <Icon icon={CircleCheck} size={16} data-slot="alert-default-icon" />;
      case "warning":
        return <Icon icon={TriangleAlert} size={16} data-slot="alert-default-icon" />;
      case "danger":
        return <Icon icon={CircleAlert} size={16} data-slot="alert-default-icon" />;
      default:
        return <Icon icon={Info} size={16} data-slot="alert-default-icon" />;
    }
  };

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.indicator, local.class)}
      data-slot="alert-indicator"
      {...rest}
    >
      {local.children ?? getDefaultIcon()}
    </dom.div>
  );
};

/** Props of the block beside the icon, which holds title and description. */
interface AlertContentProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** Usually `Alert.Title` and `Alert.Description`, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the content that is drawn as a `div`, the default. */
type AlertContentDivProps = AlertContentProps & Omit<JSX.IntrinsicElements["div"], keyof AlertContentProps>;

/** The block beside the icon, which holds title and description. */
const AlertContent = <E extends keyof JSX.IntrinsicElements = "div">(
  props: AlertContentProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AlertContentDivProps, ["class"]);
  const context = useContext(AlertContext);

  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.content, local.class)}
      data-slot="alert-content"
      {...rest}
    />
  );
};

/** Props of the line that says what happened. */
interface AlertTitleProps<E extends keyof JSX.IntrinsicElements = "p"> extends DOMRenderProps<E, undefined> {
  /** What happened, in a few words. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the title that is drawn as a `p`, the default. */
type AlertTitlePProps = AlertTitleProps & Omit<JSX.IntrinsicElements["p"], keyof AlertTitleProps>;

/** The first line of the message, which says what happened. */
const AlertTitle = <E extends keyof JSX.IntrinsicElements = "p">(
  props: AlertTitleProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AlertTitlePProps, ["class"]);
  const context = useContext(AlertContext);

  return (
    <dom.p
      class={composeSlotClassName(slotsOf(context)?.title, local.class)}
      data-slot="alert-title"
      {...rest}
    />
  );
};

/** Props of the text below the title. */
interface AlertDescriptionProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The details: why it happened and what to do now. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the description that is drawn as a `span`, the default. */
type AlertDescriptionSpanProps = AlertDescriptionProps &
  Omit<JSX.IntrinsicElements["span"], keyof AlertDescriptionProps>;

/** The text below the title with the details and what to do now. */
const AlertDescription = <E extends keyof JSX.IntrinsicElements = "span">(
  props: AlertDescriptionProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as AlertDescriptionSpanProps, ["class"]);
  const context = useContext(AlertContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.description, local.class)}
      data-slot="alert-description"
      {...rest}
    />
  );
};

export { AlertRoot, AlertIndicator, AlertContent, AlertTitle, AlertDescription };

export type {
  AlertRootProps,
  AlertIndicatorProps,
  AlertContentProps,
  AlertTitleProps,
  AlertDescriptionProps,
  AlertRootDivProps,
  AlertIndicatorDivProps,
  AlertContentDivProps,
  AlertTitlePProps,
  AlertDescriptionSpanProps,
};
