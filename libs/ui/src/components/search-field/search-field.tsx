// Ported from HeroUI v3.2.6 packages/react/src/components/search-field/search-field.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Group as GroupPrimitive } from "@rivetjs/cdk/group";
import type { GroupProps as GroupPrimitiveProps, GroupRenderProps } from "@rivetjs/cdk/group";
import { Input as InputPrimitive } from "@rivetjs/cdk/input";
import type { InputProps as InputPrimitiveProps, InputRenderProps } from "@rivetjs/cdk/input";
import { SearchField as SearchFieldPrimitive } from "@rivetjs/cdk/search-field";
import type {
  SearchFieldProps as SearchFieldPrimitiveProps,
  SearchFieldRenderProps,
} from "@rivetjs/cdk/search-field";
import { Icon } from "@rivetjs/kit/icon";
import type { IconProps } from "@rivetjs/kit/icon";
import { createContext, useContext } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Search } from "lucide";

import type { SearchFieldVariants } from "../../../styles/src/components/search-field/index.ts";
import { searchFieldVariants } from "../../../styles/src/components/search-field/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { askSearchMotion, moveSearch } from "../../utils/search-motion.ts";
import { DescriptionRoot } from "../description/description.tsx";
import { FieldErrorRoot, type FieldErrorRootProps } from "../field-error/field-error.tsx";
import { LabelRoot } from "../label/label.tsx";
import { CloseButtonRoot as CloseButton } from "../close-button/close-button.tsx";
import type { CloseButtonRootProps } from "../close-button/close-button.tsx";
import { DEV } from "#dev";

/** What the root shares with the parts inside. Empty for parts that stand outside of a `SearchField`. */
type SearchFieldContext = {
  /** Set inside of a `SearchField`: parts outside of one take only the classes of the app. */
  inField?: true;
  /** The field takes the whole width of its parent. */
  fullWidth?: boolean;
  /** The colour of the field: `primary` is white with a shadow, `secondary` grey without one. */
  variant?: SearchFieldVariants["variant"];
};

/** Connects the root with the input and what stands around it. */
const SearchFieldContext = createContext<SearchFieldContext>({});

/** The functions that give the class of each part. */
type SearchFieldSlots = ReturnType<typeof searchFieldVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, SearchFieldSlots> = {};
/** Gives the classes of all parts for a look, and makes them the first time it is asked. */
const slotsFor = (
  fullWidth: boolean | undefined,
  variant: SearchFieldVariants["variant"],
): SearchFieldSlots => (SLOTS[`${!!fullWidth}|${variant}`] ??= searchFieldVariants({ fullWidth, variant }));

/** Gives a part its classes, or `undefined` when it stands outside of a `SearchField`. */
const slotsOf = (context: SearchFieldContext): SearchFieldSlots | undefined =>
  context.inField ? slotsFor(context.fullWidth, context.variant) : undefined;

/** The props that the parts inside need to know. */
const CONTEXT_KEYS = ["fullWidth", "variant"] as const;

/** Props of the whole field: what is searched for, and what happens on a change, on Enter and on clearing. */
interface SearchFieldRootProps extends Omit<SearchFieldPrimitiveProps, "motion">, SearchFieldVariants {
  /**
   * The search is running: the glass turns into a turning ring. The field can still be typed into.
   * @default false
   */
  isPending?: boolean;
  /** Cleared words leave and the clear button turns in and out. Read once. @default true */
  isAnimated?: boolean;
  /** The words over the field. Only without `children`. */
  label?: Content;
  /** A line of help under the field. Only without `children`. */
  description?: Content;
  /** What a person reads under the field while it is invalid. Only without `children`. */
  errorMessage?: FieldErrorRootProps["children"];
  /** Grey text in the empty input. Only without `children`, otherwise it goes to `SearchField.Input`. */
  placeholder?: string;
}

/** The props that change the class of the field. */
const ROOT_STYLE = ["class", "fullWidth", "variant"] as const;

/** The whole field. It keeps what is typed: Enter sends it, Escape clears it. */
const SearchFieldRoot = (props: SearchFieldRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "description",
    "errorMessage",
    "fullWidth",
    "isAnimated",
    "isPending",
    "label",
    "placeholder",
    "variant",
  ]);
  const isAnimated = local.isAnimated !== false;
  if (isAnimated) clientEffect(askSearchMotion, { when: "interaction" });
  if (DEV && local.children !== undefined)
    DEV.shorthandIgnored("SearchField", local, ["label", "description", "errorMessage", "placeholder"]);
  // Getters only when a field is live, so parts of a plain field keep their class as a plain text.
  const contextValue: SearchFieldContext = hasLiveProp(local, CONTEXT_KEYS)
    ? {
        inField: true,
        /** Read by the parts when asked, so a live prop changes them in place. */
        get fullWidth() {
          return local.fullWidth;
        },
        /** Read by the parts when asked, so a live prop changes them in place. */
        get variant() {
          return local.variant;
        },
      }
    : { inField: true, fullWidth: local.fullWidth, variant: local.variant };

  /** The class of the field, ours and the app's together. */
  const classOf = (): string | ((values: SearchFieldRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsFor(local.fullWidth, local.variant).base());
  const cls = hasLiveProp(local, ROOT_STYLE)
    ? (values: SearchFieldRenderProps) => renderClass(classOf(), values)
    : classOf();

  // The cdk root reads `data-*` once: a live value goes in as an accessor.
  /** The value of `data-pending`, which turns the glass into a ring that turns. */
  const pending = (): "true" | undefined => (local.isPending ? "true" : undefined);

  // A function: JSX makes its elements at once, and the parts need the provider around them.
  /** The field with its parts, made inside the provider. */
  const content = () => (
    <SearchFieldPrimitive
      data-animated={isAnimated ? undefined : "false"}
      data-pending={(hasLiveProp(local, ["isPending"]) ? pending : pending()) as never}
      data-slot="search-field"
      motion={isAnimated ? moveSearch : undefined}
      {...(rest as object)}
      class={cls as never}
    >
      {local.children === undefined ? (
        <>
          {local.label !== undefined && <LabelRoot>{local.label}</LabelRoot>}
          <SearchFieldGroup>
            <SearchFieldSearchIcon />
            <SearchFieldInput placeholder={local.placeholder} />
            <SearchFieldClearButton />
          </SearchFieldGroup>
          {local.description !== undefined && <DescriptionRoot>{local.description}</DescriptionRoot>}
          {local.errorMessage !== undefined && <FieldErrorRoot>{local.errorMessage}</FieldErrorRoot>}
        </>
      ) : (
        (local.children as Content)
      )}
    </SearchFieldPrimitive>
  );

  return (
    <Provider token={SearchFieldContext} value={contextValue}>
      {content()}
    </Provider>
  );
};

/** Props of the box around the glass, the input and the clear button. */
interface SearchFieldGroupProps extends GroupPrimitiveProps {}

/** The box that looks like one field, with the glass, the input and the clear button in it. */
const SearchFieldGroup = (props: SearchFieldGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SearchFieldContext);
  /** The class of the box, ours and the app's together. */
  const classOf = (): string | ((values: GroupRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.group());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: GroupRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <GroupPrimitive class={cls as never} data-slot="search-field-group" {...(rest as object)}>
      {local.children as Content}
    </GroupPrimitive>
  );
};

/** Props of the line a person types into, the same as of an `Input`. */
interface SearchFieldInputProps extends InputPrimitiveProps {}

/** The line a person types into. The box around it draws the field, the input itself has no frame. */
const SearchFieldInput = (props: SearchFieldInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(SearchFieldContext);
  /** The class of the input, ours and the app's together. */
  const classOf = (): string | ((values: InputRenderProps) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.input());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: InputRenderProps) => renderClass(classOf(), values)
      : classOf();

  return <InputPrimitive class={cls as never} data-slot="search-field-input" {...(rest as object)} />;
};

/** Props of the glass before the words, together with everything an `Icon` takes. */
interface SearchFieldSearchIconProps extends Omit<IconProps, "icon" | "class"> {
  /**
   * An icon of yours in place of the glass. It stands in a `span` with our class.
   * @default a magnifying glass
   */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The glass before the words. With `isPending` of the field it becomes a ring that turns. */
const SearchFieldSearchIcon = (props: SearchFieldSearchIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(SearchFieldContext);

  if (local.children !== undefined) {
    return (
      <span
        class={composeSlotClassName(slotsOf(context)?.searchIcon, local.class)}
        data-slot="search-field-search-icon"
        {...(rest as object)}
      >
        {local.children}
      </span>
    );
  }

  return (
    <Icon
      class={composeSlotClassName(slotsOf(context)?.searchIcon, local.class)}
      data-slot="search-field-search-icon"
      icon={Search}
      size={16}
      {...(rest as Omit<IconProps, "icon">)}
    />
  );
};

/** Props of the button that clears the words, the same as of a `CloseButton`. */
interface SearchFieldClearButtonProps extends CloseButtonRootProps {}

/** The cross that clears the words. It is there only while something is typed. */
const SearchFieldClearButton = (props: SearchFieldClearButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(SearchFieldContext);
  /** The class of the button, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class as never, slotsOf(context)?.clearButton());
  const cls =
    hasLiveProp(local, ["class"]) || hasLiveProp(context, CONTEXT_KEYS)
      ? (values: never) => renderClass(classOf(), values)
      : classOf();

  // Named here, or the "Close" of the button hides the "Clear search" that the field gives in the language.
  return (
    <CloseButton
      aria-label={undefined}
      class={cls as never}
      data-slot="search-field-clear-button"
      slot="clear"
      {...(rest as object)}
    />
  );
};

export {
  SearchFieldRoot,
  SearchFieldGroup,
  SearchFieldInput,
  SearchFieldSearchIcon,
  SearchFieldClearButton,
  SearchFieldContext,
};

export type {
  SearchFieldRootProps,
  SearchFieldGroupProps,
  SearchFieldInputProps,
  SearchFieldSearchIconProps,
  SearchFieldClearButtonProps,
};
