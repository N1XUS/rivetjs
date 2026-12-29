// Ported from HeroUI v3.2.6 packages/react/src/components/switch/switch.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  SwitchButton as SwitchButtonPrimitive,
  SwitchField as SwitchFieldPrimitive,
  SwitchFieldContext,
} from "@rivetjs/cdk/switch";
import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { FormValidationContext } from "@rivetjs/cdk/form";
import type {
  SwitchButtonProps as SwitchButtonPrimitiveProps,
  SwitchButtonRenderProps,
  SwitchFieldProps as SwitchFieldPrimitiveProps,
  SwitchFieldRenderProps,
} from "@rivetjs/cdk/switch";
import { LabelContext } from "@rivetjs/cdk/label";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { SwitchVariants } from "../../../styles/src/components/switch/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { hasLiveProp, renderClass, splitLive, renderChildren } from "../../utils/live.tsx";
import { DescriptionRoot } from "../description/description.tsx";
import { SwitchContext, slotsFor, slotsOf } from "./context.ts";
import type { NativeSwitch } from "./context.ts";
import { pullSwitch } from "./switch-drag.ts";
import { DEV } from "#dev";

const LABEL_SPAN_CONTEXT = { elementType: "span" as const };

// The browser can do a switch alone: `:checked` and `:hover` give the look, the label and Space turn it. The build marks the places
// where nothing else sees or changes the state (`$native`). There the parts are plain HTML, and the page needs no script for them.
// @rivet-native SwitchRoot(children,class,size,label,defaultSelected,isDisabled,name,value,id) SwitchContent(children,class) SwitchControl(children,class) SwitchThumb(children,class) SwitchIcon(children,class,when)
const NATIVE_ROOT_KEYS = new Set([
  "$native",
  "children",
  "class",
  "size",
  "label",
  "description",
  "defaultSelected",
  "isDisabled",
  "name",
  "value",
  "id",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "aria-details",
]);

/** Whether plain HTML can show this prop: a fixed value under a name it knows, and no function except JSX children. */
const isStill = (key: string, { get, value }: PropertyDescriptor): boolean => {
  if (get !== undefined || !(NATIVE_ROOT_KEYS.has(key) || key.startsWith("data-"))) return false;
  return typeof value !== "function" || (key === "children" && isSlot(value));
};

/** The input for plain HTML, or `null` when this switch needs its script: a live prop, or a form or a field around it. */
const nativeSwitch = (props: SwitchRootProps): NativeSwitch | null => {
  if ((props as Record<string, unknown>).$native !== 1) return null;
  for (const key in props) if (!isStill(key, Object.getOwnPropertyDescriptor(props, key)!)) return null;
  // Only the cdk field links the help to the input.
  if (props.description !== undefined) return null;
  if (useContext(SwitchFieldContext) || useContext(FormValidationContext) !== undefined) return null;
  const native: Record<string, unknown> = {};
  for (const key in props) {
    const value = (props as Record<string, unknown>)[key];
    if (key === "defaultSelected" && value) native.checked = true;
    else if (key === "isDisabled" && value) native.disabled = true;
    else if (/^(name|value|id|aria-.*)$/.test(key)) native[key] = value;
  }
  return native as NativeSwitch;
};

/** Props of the whole switch: whether it is on, its words, and what the form gets. */
interface SwitchRootProps extends SwitchFieldPrimitiveProps, SwitchVariants {
  /** The words beside the switch. Only without `children`, when track and thumb are drawn too. */
  label?: Content;
  /** A line of help under the words. Only without `children`. */
  description?: Content;
  /**
   * The new state is asked for and not answered yet: the thumb is over already, the track is pale and a thin ring turns in the thumb.
   * Another press still turns it back. When the answer is no, set `isSelected` back.
   */
  isPending?: boolean;
}

/** Turns something on or off, with its words and its help. The thumb can be pressed or pulled. */
const SwitchRoot = (props: SwitchRootProps): JSX.Element => {
  const native = nativeSwitch(props);
  if (native) {
    const size = props.size;
    const contextValue: SwitchContext = { inSwitch: true, size, native };
    const data: Record<string, unknown> = {};
    for (const key in props) if (key.startsWith("data-")) data[key] = (props as Record<string, unknown>)[key];
    return (
      <div
        {...data}
        data-slot="switch"
        class={composeTwRenderProps(props.class as never, slotsFor(size).base()) as string}
        data-disabled={native.disabled}
        data-native=""
      >
        <Provider token={SwitchContext} value={contextValue}>
          {props.children === undefined ? (
            <SwitchContent>
              <SwitchControl>
                <SwitchThumb />
              </SwitchControl>
              {props.label}
            </SwitchContent>
          ) : (
            (props.children as Content)
          )}
        </Provider>
      </div>
    );
  }
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "label",
    "size",
    "isSelected",
    "isDisabled",
    "isPending",
    "$native" as never,
  ]);
  if (DEV && local.children !== undefined) DEV.shorthandIgnored("Switch", local, ["label", "description"]);
  const live = hasLiveProp(local, ["class", "size"]);
  /** The class of the switch, ours and the app's together. */
  const classOf = (): string | ((values: SwitchFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.size).base());
  const cls = live ? (values: SwitchFieldRenderProps) => renderClass(classOf(), values) : classOf();

  return (
    <SwitchFieldPrimitive
      data-slot="switch"
      {...(rest as Omit<SwitchFieldPrimitiveProps, "children" | "class">)}
      class={cls as never}
      isDisabled={local.isDisabled as never}
      isSelected={local.isSelected as never}
      data-pending={local.isPending || undefined}
    >
      {(state: SwitchFieldRenderProps) => {
        const contextValue: SwitchContext = live
          ? {
              inSwitch: true,
              /** Read by the parts when asked, so a live prop changes them in place. */
              get size() {
                return local.size;
              },
              state,
            }
          : { inSwitch: true, size: local.size, state };
        return (
          <Provider token={SwitchContext} value={contextValue}>
            {local.children === undefined ? (
              <>
                <SwitchContent>
                  <SwitchControl>
                    <SwitchThumb />
                  </SwitchControl>
                  {local.label}
                </SwitchContent>
                {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
              </>
            ) : (
              renderChildren(local.children, state)
            )}
          </Provider>
        );
      }}
    </SwitchFieldPrimitive>
  );
};

/** Props of the label that is pressed: track and words stand in it. */
interface SwitchContentProps extends SwitchButtonPrimitiveProps {}

/** The label with the input, the track and the words. Help and error stand after it, not in it. */
const SwitchContent = (props: SwitchContentProps): JSX.Element => {
  const context = useContext(SwitchContext);
  const native = context.native;
  if (native) {
    return (
      <label
        data-slot="switch-content"
        class={composeTwRenderProps(props.class as never, slotsOf(context)?.content()) as string}
        data-disabled={native.disabled}
        data-nc=""
      >
        <span style={visuallyHidden}>
          <input {...native} type="checkbox" role="switch" />
        </span>
        <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
          {props.children as Content}
        </Provider>
      </label>
    );
  }
  const [local, rest] = splitLive(props, ["children", "class", "onPointerDown"]);
  const field = context.state;
  /** The class of this part, ours and the app's together. */
  const classOf = (): string | ((values: SwitchButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.content());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, ["size"])
      ? (values: SwitchButtonRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <SwitchButtonPrimitive
      data-slot="switch-content"
      {...(rest as object)}
      class={cls as never}
      onPointerDown={(event: PointerEvent) => {
        if (appFirst(local.onPointerDown, event) && field) void pullSwitch(event, field);
      }}
    >
      {(state: SwitchButtonRenderProps) => (
        <Provider token={LabelContext} value={LABEL_SPAN_CONTEXT}>
          {renderChildren(local.children, state)}
        </Provider>
      )}
    </SwitchButtonPrimitive>
  );
};

/** Props of our own for the track. */
interface SwitchControlProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The thumb, as a rule a `Switch.Thumb`, and icons on the track. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the track, together with everything a `span` takes. */
type SwitchControlSpanProps = SwitchControlProps &
  Omit<JSX.IntrinsicElements["span"], keyof SwitchControlProps>;

/** The track on which the thumb goes over. */
const SwitchControl = <E extends keyof JSX.IntrinsicElements = "span">(
  props: SwitchControlProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SwitchControlSpanProps, ["children", "class"]);
  const context = useContext(SwitchContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.control, local.class)}
      data-slot="switch-control"
      data-switch-track={context.native ? undefined : ""}
      {...rest}
    >
      {local.children}
    </dom.span>
  );
};

/** Props of our own for the thumb. */
interface SwitchThumbProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** An icon in the thumb, if there is one. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of the thumb, together with everything a `span` takes. */
type SwitchThumbSpanProps = SwitchThumbProps & Omit<JSX.IntrinsicElements["span"], keyof SwitchThumbProps>;

/** The round thumb. It follows the finger that pulls it. */
const SwitchThumb = <E extends keyof JSX.IntrinsicElements = "span">(
  props: SwitchThumbProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SwitchThumbSpanProps, ["children", "class"]);
  const context = useContext(SwitchContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.thumb, local.class)}
      data-slot="switch-thumb"
      data-switch-thumb={context.native ? undefined : ""}
      {...rest}
    >
      {local.children}
    </dom.span>
  );
};

/** Props of our own for an icon in the thumb or on the track. */
interface SwitchIconProps<E extends keyof JSX.IntrinsicElements = "span"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The icon, as a rule an `Icon` of `@rivetjs/kit`. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Shown in this state only. One of each: they turn into one another as the thumb goes over. */
  when?: "on" | "off";
}

/** Props of the icon, together with everything a `span` takes. */
type SwitchIconSpanProps = SwitchIconProps & Omit<JSX.IntrinsicElements["span"], keyof SwitchIconProps>;

/** An icon of the switch, for both states or for one. */
const SwitchIcon = <E extends keyof JSX.IntrinsicElements = "span">(
  props: SwitchIconProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SwitchIconSpanProps, ["children", "class", "when"]);
  const context = useContext(SwitchContext);

  return (
    <dom.span
      class={composeSlotClassName(slotsOf(context)?.icon, local.class)}
      data-slot="switch-icon"
      data-when={local.when}
      {...rest}
    >
      {local.children}
    </dom.span>
  );
};

export { SwitchRoot, SwitchContent, SwitchControl, SwitchThumb, SwitchIcon, SwitchContext };
export type {
  SwitchRootProps,
  SwitchContentProps,
  SwitchControlProps,
  SwitchThumbProps,
  SwitchIconProps,
  SwitchFieldRenderProps,
  SwitchButtonRenderProps,
};
export type { SwitchControlSpanProps, SwitchThumbSpanProps, SwitchIconSpanProps };
