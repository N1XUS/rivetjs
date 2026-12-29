import {
  DropZone as DropZonePrimitive,
  type DropZoneProps as DropZonePrimitiveProps,
  type DropZoneRenderProps,
} from "@rivetjs/cdk/drop-zone";
import { Text as TextPrimitive } from "@rivetjs/cdk/text";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { CloudUpload } from "lucide";

import { dropZoneVariants } from "../../../styles/src/components/drop-zone/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = dropZoneVariants();

/** Props of the parts that are drawn as a `div`. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};
/** Props of the parts that are drawn as a `span`. */
type SpanProps = Omit<JSX.IntrinsicElements["span"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Props of the wrapper around area, input and list. */
interface DropZoneRootProps extends DivProps {
  /** Draws the wrapper as an element of yours. Spread what it gets onto that element. */
  render?: (props: Record<string, unknown>) => JSX.Element;
}

/** The wrapper around area, input and list. A trigger looks for its input in here. */
const DropZoneRoot = (props: DropZoneRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "render"]);
  const attrs = {
    ...rest,
    class: composeSlotClassName(SLOTS.base, local.class),
    "data-slot": "drop-zone",
    "data-drop-zone": "",
  };
  if (local.render) return local.render({ ...attrs, children: local.children });
  return <div {...attrs}>{local.children}</div>;
};

/** Props of the area, such as `onDrop` and `getDropOperation`. */
type DropZoneAreaProps = DropZonePrimitiveProps;

/** The area onto which files are dropped or pasted. `onDrop` gets them. */
const DropZoneArea = (props: DropZoneAreaProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const cls = composeTwRenderProps(local.class as never, SLOTS.area()) as
    string | ((values: DropZoneRenderProps) => string);
  return <DropZonePrimitive data-slot="drop-zone-area" {...rest} class={cls} />;
};

/** The icon in the area, a cloud with an arrow unless you give it children. */
const DropZoneIcon = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.icon, local.class)}
      data-slot="drop-zone-icon"
      {...rest}
    >
      {local.children ?? <Icon icon={CloudUpload} size={20} />}
    </span>
  );
};

/** The main text in the area, which also names it for screen readers. */
const DropZoneLabel = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <TextPrimitive
      slot="label"
      class={composeSlotClassName(SLOTS.label, local.class)}
      data-slot="drop-zone-label"
      {...(rest as object)}
    >
      {local.children}
    </TextPrimitive>
  );
};

/** The smaller text in the area, for the kinds and sizes of files you take. */
const DropZoneDescription = (props: SpanProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <span
      class={composeSlotClassName(SLOTS.description, local.class)}
      data-slot="drop-zone-description"
      {...rest}
    >
      {local.children}
    </span>
  );
};

/** Props of the hidden input that opens the file picker. */
interface DropZoneInputProps {
  /**
   * The kinds of files the picker offers, such as `"image/*,.pdf"`. Dropped files are not checked against it.
   */
  accept?: string;
  /** Lets people pick more than one file at once. */
  multiple?: boolean;
  /** Called with the files from the picker. Dropped ones go to `onDrop` of the area. */
  onSelect?: (files: FileList) => void;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Name of the field when the files are sent with a form. */
  name?: string;
  /** Keeps the triggers from opening the picker. */
  isDisabled?: boolean;
}

/** The hidden input that opens the file picker. Put one next to the area for the triggers to work. */
const DropZoneInput = (props: DropZoneInputProps): JSX.Element => {
  const [local] = splitLive(props, ["accept", "multiple", "onSelect", "class", "name", "isDisabled"]);
  const onSelect = local.onSelect;
  return (
    <input
      class={composeSlotClassName(SLOTS.input, local.class)}
      data-slot="drop-zone-input"
      data-drop-zone-input=""
      type="file"
      accept={local.accept}
      multiple={local.multiple}
      name={local.name}
      disabled={local.isDisabled}
      tabIndex={-1}
      aria-hidden="true"
      hidden
      onChange={(event: Event) => {
        const input = event.currentTarget as HTMLInputElement;
        if (input.files) onSelect?.(input.files);
      }}
    />
  );
};

/** Props of the button that opens the file picker. */
type DropZoneTriggerProps = Omit<ButtonRootProps, "onPress">;

/** The button that opens the file picker of this drop zone. The same file can be picked twice in a row. */
const DropZoneTrigger = (props: DropZoneTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "variant", "size"]);
  return (
    <ButtonRoot
      variant={local.variant ?? "secondary"}
      size={local.size ?? "sm"}
      class={composeTwRenderProps(local.class as never, SLOTS.trigger())}
      data-slot="drop-zone-trigger"
      onPress={(event) => {
        const root = (event.target as Element | null)?.closest?.("[data-drop-zone]");
        const input = root?.querySelector<HTMLInputElement>("input[data-drop-zone-input]");
        if (!input || input.disabled) return;
        input.value = "";
        input.click();
      }}
      {...rest}
    >
      {local.children ?? "Select files"}
    </ButtonRoot>
  );
};

export {
  DropZoneRoot,
  DropZoneArea,
  DropZoneIcon,
  DropZoneLabel,
  DropZoneDescription,
  DropZoneInput,
  DropZoneTrigger,
};
export type {
  DropZoneRootProps,
  DropZoneAreaProps,
  DivProps as DropZoneDivProps,
  SpanProps as DropZoneSpanProps,
  DropZoneInputProps,
  DropZoneTriggerProps,
};
