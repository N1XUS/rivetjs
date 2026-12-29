import { NumberValuePrefix, NumberValueRoot, NumberValueSuffix, NumberValueValue } from "./number-value.tsx";
import type { NumberValuePartProps, NumberValueRootProps } from "./number-value.tsx";

/** A number written the way the reader's language does it. */
export const NumberValue = Object.assign(NumberValueRoot, {
  Root: NumberValueRoot,
  Prefix: NumberValuePrefix,
  Value: NumberValueValue,
  Suffix: NumberValueSuffix,
});

/** The props of all parts by name, such as `NumberValue["PartProps"]`. */
export type NumberValue = {
  Props: NumberValueRootProps;
  RootProps: NumberValueRootProps;
  PartProps: NumberValuePartProps;
};

export {
  NumberValueRoot,
  NumberValuePrefix,
  NumberValueValue,
  NumberValueSuffix,
  formatNumberValue,
} from "./number-value.tsx";
export type {
  NumberValueRootProps,
  NumberValueRootProps as NumberValueProps,
  NumberValueFormatProps,
  NumberValuePartProps,
} from "./number-value.tsx";

export { numberValueVariants } from "../../../styles/src/components/number-value/index.ts";

export type { NumberValueVariants } from "../../../styles/src/components/number-value/index.ts";
