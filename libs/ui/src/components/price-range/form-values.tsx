import type { PriceRangeValue } from "@rivetjs/cdk/price-range";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

/** Props of the hidden inputs. An end without a name is not sent. */
interface FormValuesProps {
  /** Name of the lower price in the form. */
  fromName: string | undefined;
  /** Name of the upper price in the form. */
  toName: string | undefined;
  /** The range at the start. The behaviour writes the later ones. */
  value: PriceRangeValue;
}

/** The range for a form, in the smallest unit. An open end is sent as nothing. */
export const FormValues = (props: FormValuesProps): JSX.Element => {
  const [from, to] = untrack(() => props.value);
  return (
    <>
      {props.fromName ? (
        <input type="hidden" data-price-value="from" name={props.fromName} value={String(from ?? "")} />
      ) : null}
      {props.toName ? (
        <input type="hidden" data-price-value="to" name={props.toName} value={String(to ?? "")} />
      ) : null}
    </>
  );
};
