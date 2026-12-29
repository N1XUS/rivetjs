// Ported from HeroUI v3.2.6 packages/react/src/components/autocomplete/autocomplete.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createFilter, type Filter } from "@rivetjs/cdk/i18n/filter";
import { Select as SelectPrimitive } from "@rivetjs/cdk/select/parts";
import type { SelectPartsProps, SelectPartsRenderProps } from "@rivetjs/cdk/select/parts";
import { Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { signal } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import type { AutocompleteVariants } from "../../../styles/src/components/autocomplete/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { accessorIfLive, hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { ListMotionContext, motionOf } from "../../utils/motion-context.ts";
import { LabelRoot } from "../label/label.tsx";
import { ListBoxRoot } from "../list-box/list-box.tsx";
import { SearchFieldRoot } from "../search-field/search-field.tsx";
import { createTagMarks, takesSeveral } from "../../utils/selected-tags/keys.ts";
import type { ChosenOnly } from "../../utils/selected-tags/index.ts";
import { AutocompleteContext, slotsOf } from "./context.ts";
import { AutocompleteIndicator, AutocompleteTrigger, AutocompleteValue } from "./field.tsx";
import { AutocompleteFilter, AutocompletePopover } from "./panel.tsx";
import { DEV } from "#dev";

/** Props of the whole field: what can be chosen, what is chosen, and how the search works. */
type AutocompleteRootProps<M extends "single" | "multiple" = "single", T extends object = object> = Omit<
  SelectPartsProps<M>,
  "children"
> &
  AutocompleteVariants & {
    /** Called after the choice was cleared with the clear button. */
    onClear?: () => void;
    /**
     * The words over the field. With it (or `items`) the root makes trigger, panel, search field and list itself, and `children`
     * are only the options.
     */
    label?: Content;
    /**
     * Says whether an option fits what was typed. Only with `label` or `items`.
     * @default the text is somewhere in the option, with capitals and accents ignored
     */
    filter?: (textValue: string, inputValue: string) => boolean;
    /** What screen readers say for the search field. Only with `label` or `items`. @default "Search" */
    searchLabel?: string;
    /**
     * The panel comes out of the field, the value changes with motion, options move to their new places when they are filtered. The panel
     * and the value read it once.
     * @default true
     */
    isAnimated?: boolean;
  } & (
    | {
        /** Left out: the options stand in `children`. */
        items?: undefined;
        /** The parts of the field in your order, or with `label` only the options. */
        children?: SelectPartsProps<M>["children"];
      }
    | {
        /**
         * The options as data. The root then makes trigger, panel, search field and list itself. Ignored when `children` are
         * parts.
         */
        items: Iterable<T>;
        /** Gives the `Autocomplete.Item` for one entry of `items`. */
        children?: (item: T) => Content;
      }
  );

/** Compares texts, made when something is typed for the first time: it is slow to make. */
let collator: Filter | undefined;
/** Whether the text is somewhere in the option, with capitals and accents ignored. */
function containsText(textValue: string, inputValue: string): boolean {
  return (collator ??= createFilter({ sensitivity: "base" })).contains(textValue, inputValue);
}

/** The whole field. It keeps what is chosen, and knows whether the panel is open. */
function AutocompleteRoot<M extends "single" | "multiple" = "single", T extends object = object>(
  props: AutocompleteRootProps<M, T>,
): JSX.Element {
  const [local, rest] = splitLive(props as AutocompleteRootProps, [
    "children",
    "class",
    "filter",
    "fullWidth",
    "isAnimated",
    "isDisabled",
    "items",
    "label",
    "onClear",
    "searchLabel",
    "variant",
  ]);
  const triggerRef = createRef<HTMLDivElement>();
  const isMultiple = takesSeveral(rest);
  const only = isMultiple ? signal<ChosenOnly | null>(null) : undefined;
  const marks = isMultiple ? createTagMarks() : undefined;
  const contextValue: AutocompleteContext = hasLiveProp(local, ["fullWidth", "variant", "isDisabled"])
    ? {
        inAutocomplete: true,
        only,
        marks,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
        /** Read by the parts when asked: whether the field can be opened now. */
        get isDisabled() {
          return local.isDisabled;
        },
        onClear: local.onClear,
        triggerRef,
      }
    : {
        inAutocomplete: true,
        only,
        marks,
        fullWidth: local.fullWidth,
        variant: local.variant,
        isDisabled: local.isDisabled,
        onClear: local.onClear,
        triggerRef,
      };
  /** The class of the field, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(local.class as never, slotsOf(contextValue)?.base()) as
      string | ((v: SelectPartsRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "fullWidth", "variant"])
    ? (values: SelectPartsRenderProps) => renderClass(classOf(), values)
    : classOf();
  // Parts as children win over `items`. Decided once: a later change of either does not switch the form.
  const compound = local.items !== undefined && isSlot(local.children);
  if (DEV && compound) DEV.itemsIgnored("Autocomplete");
  const auto = !compound && (local.label !== undefined || local.items !== undefined);
  /** The field with its parts, made inside the providers because JSX makes its elements at once. */
  const content = () => (
    <SelectPrimitive
      data-slot="autocomplete"
      {...(rest as SelectPartsProps)}
      class={cls as never}
      isDisabled={local.isDisabled}
    >
      {auto ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          <AutocompleteTrigger>
            <AutocompleteValue />
            <AutocompleteIndicator />
          </AutocompleteTrigger>
          <AutocompletePopover>
            <AutocompleteFilter filter={local.filter ?? containsText}>
              <SearchFieldRoot autoFocus aria-label={local.searchLabel ?? "Search"} variant="secondary" />
              <ListBoxRoot items={accessorIfLive(local, "items") as Iterable<object> | undefined}>
                {local.children as never}
              </ListBoxRoot>
            </AutocompleteFilter>
          </AutocompletePopover>
        </>
      ) : (
        (local.children as SelectPartsProps["children"])
      )}
    </SelectPrimitive>
  );

  return (
    <Provider token={AutocompleteContext} value={contextValue}>
      <Provider token={ListMotionContext} value={motionOf(local)}>
        {content()}
      </Provider>
    </Provider>
  );
}

export { AutocompleteRoot };
export type { AutocompleteRootProps };
