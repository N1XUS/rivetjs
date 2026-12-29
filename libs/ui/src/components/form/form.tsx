// Ported from HeroUI v3.2.6 packages/react/src/components/form/form.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Form as FormPrimitive } from "@rivetjs/cdk/form";
import type { FormProps as FormPrimitiveProps, ValidationErrors } from "@rivetjs/cdk/form";
import {
  defaultValue,
  fieldIssues,
  formatIssue,
  formId,
  onBlur,
  onInput,
  onInvalid,
  onSubmit,
  submitting,
} from "@rivetjs/forms";
import type { Form as FormStore, FormDefinition, Issue } from "@rivetjs/forms";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { FormFieldsContext, type FormFields } from "../../utils/form-fields.ts";
import { splitLive } from "../../utils/live.tsx";

/**
 * Props of the whole form: where it is sent, how it is checked, and the store it belongs to if there is one.
 */
interface FormRootProps extends Omit<FormPrimitiveProps, "onSubmit"> {
  /**
   * A store of `@rivetjs/forms`, made by `createForm(definition, …)`. Fields join it by their `name`. Needs
   * `definition`.
   */
  form?: FormStore<any>;
  /** What the store was made from: the result of `defineForm`, at the top of a module. Only with `form`. */
  definition?: FormDefinition<any>;
  /**
   * Gives the words for an issue, for example in the language of the reader. Only with `form`.
   * @default the message of the issue, else its key
   */
  format?: (issue: Issue) => string;
  /**
   * Called when the form is sent. With `form` it also gets a promise that gives `true` once the data was
   * accepted.
   */
  onSubmit?: (event: SubmitEvent, result?: Promise<boolean> | undefined) => void;
}

/** The style of an element that takes no part in the layout. */
const CONTENTS = { display: "contents" };

/**
 * The whole form. With a store of `@rivetjs/forms` it also sends the data, and its fields show the issues of
 * the store.
 */
const FormRoot = (props: FormRootProps): JSX.Element => {
  const form = props.form;
  if (!form) return <FormPrimitive {...(props as FormPrimitiveProps)} />;
  const [local, rest] = splitLive(props, [
    "children",
    "definition",
    "form",
    "format",
    "onInvalid",
    "onSubmit",
  ]);
  /** What the store found wrong, as text by the name of the field. */
  const errors = (): ValidationErrors => {
    const out: ValidationErrors = {};
    for (const [path, list] of fieldIssues(form))
      out[path] = list.map((issue) => formatIssue(issue, local.format));
    return out;
  };
  const children = local.children;
  // The cdk form passes on no input or focus events. The wrapper takes them for the store.
  /** The form with its fields, made inside the provider because JSX makes its elements at once. */
  const content = () => (
    <FormPrimitive
      id={formId(form)}
      method="post"
      action={"?/" + local.definition!.name}
      validationBehavior="aria"
      validationErrors={errors}
      {...(rest as FormPrimitiveProps)}
      onInvalid={(event: Event) => {
        onInvalid(local.definition!, form, event);
        local.onInvalid?.(event);
      }}
      onSubmit={(event: SubmitEvent) => {
        const result = onSubmit(local.definition!, form, event);
        local.onSubmit?.(event, result);
      }}
    >
      <div
        style={CONTENTS}
        onInput={(event: InputEvent) => onInput(local.definition!, form, event)}
        onFocusOut={(event: FocusEvent) => onBlur(local.definition!, form, event)}
      >
        {children as Content}
      </div>
    </FormPrimitive>
  );

  const fields: FormFields = {
    defaultValue: (name: string) => defaultValue(form, name as never),
    submitting: () => submitting(form),
  };
  return (
    <Provider token={FormFieldsContext} value={fields}>
      {content()}
    </Provider>
  );
};

export { FormRoot };

export type { FormRootProps };
