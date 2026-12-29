// Ported from HeroUI v3.2.6 packages/react/src/components/accordion/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import {
  AccordionBody,
  AccordionHeading,
  AccordionIndicator,
  AccordionItem,
  AccordionPanel,
  AccordionRoot,
  AccordionTrigger,
} from "./accordion.tsx";
import type {
  AccordionBodyDivProps,
  AccordionHeadingProps,
  AccordionIndicatorSvgProps,
  AccordionItemProps,
  AccordionPanelProps,
  AccordionRootProps,
  AccordionTriggerProps,
} from "./props.ts";

/** Questions with answers that open and close, one at a time unless you allow more. */
export const Accordion = Object.assign(AccordionRoot, {
  Root: AccordionRoot,
  Item: AccordionItem,
  Heading: AccordionHeading,
  Trigger: AccordionTrigger,
  Panel: AccordionPanel,
  Indicator: AccordionIndicator,
  Body: AccordionBody,
});

/** The props of all parts by name, such as `Accordion["ItemProps"]`. */
export type Accordion = {
  Props: AccordionRootProps;
  RootProps: AccordionRootProps;
  ItemProps: AccordionItemProps;
  HeadingProps: AccordionHeadingProps;
  TriggerProps: AccordionTriggerProps;
  PanelProps: AccordionPanelProps;
  IndicatorProps: AccordionIndicatorSvgProps;
  BodyProps: AccordionBodyDivProps;
};

export {
  AccordionRoot,
  AccordionItem,
  AccordionHeading,
  AccordionTrigger,
  AccordionPanel,
  AccordionIndicator,
  AccordionBody,
};

export type {
  AccordionRootProps,
  AccordionRootProps as AccordionProps,
  AccordionItemProps,
  AccordionHeadingProps,
  AccordionTriggerProps,
  AccordionPanelProps,
  AccordionIndicatorProps,
  AccordionBodyProps,
} from "./props.ts";

export { accordionVariants } from "../../../styles/src/components/accordion/index.ts";

export type { AccordionVariants } from "../../../styles/src/components/accordion/index.ts";
