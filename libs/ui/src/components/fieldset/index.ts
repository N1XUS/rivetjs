// Ported from HeroUI v3.2.6 packages/react/src/components/fieldset/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { FieldGroup, FieldsetActions, FieldsetLegend, FieldsetRoot } from "./fieldset.tsx";
import type {
  FieldGroupDivProps,
  FieldsetActionsDivProps,
  FieldsetLegendLegendProps,
  FieldsetRootFieldsetProps,
} from "./fieldset.tsx";

/** Fields that belong together, such as an address, under one heading that screen readers say with them. */
export const Fieldset = Object.assign(FieldsetRoot, {
  Root: FieldsetRoot,
  Legend: FieldsetLegend,
  Group: FieldGroup,
  Actions: FieldsetActions,
});

/** The props of all parts by name, such as `Fieldset["LegendProps"]`. */
export type Fieldset = {
  Props: FieldsetRootFieldsetProps;
  RootProps: FieldsetRootFieldsetProps;
  LegendProps: FieldsetLegendLegendProps;
  GroupProps: FieldGroupDivProps;
  ActionsProps: FieldsetActionsDivProps;
};

export { FieldsetRoot, FieldsetLegend, FieldGroup, FieldsetActions };

export type {
  FieldsetRootProps,
  FieldsetRootProps as FieldsetProps,
  FieldsetLegendProps,
  FieldGroupProps,
  FieldsetActionsProps,
} from "./fieldset.tsx";

export { fieldsetVariants } from "../../../styles/src/components/fieldset/index.ts";

export type { FieldsetVariants } from "../../../styles/src/components/fieldset/index.ts";
