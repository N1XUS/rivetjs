import { SplitBillBar } from "./bar.tsx";
import type { SplitBillBarProps } from "./bar.tsx";
import { SplitBillEvenButton, SplitBillFooter } from "./footer.tsx";
import type { SplitBillEvenButtonProps, SplitBillFooterProps } from "./footer.tsx";
import { SplitBillHead, SplitBillTotal } from "./head.tsx";
import type { SplitBillHeadProps, SplitBillTotalProps } from "./head.tsx";
import { SplitBillPeople } from "./people.tsx";
import type { SplitBillPeopleProps } from "./people.tsx";
import {
  SplitBillPersonAmount,
  SplitBillPersonCheck,
  SplitBillPersonName,
  SplitBillPersonRow,
} from "./person.tsx";
import type {
  SplitBillPersonAmountProps,
  SplitBillPersonCheckProps,
  SplitBillPersonNameProps,
  SplitBillPersonProps,
} from "./person.tsx";
import { SplitBillRoot } from "./root.tsx";
import type { SplitBillRootProps } from "./root.tsx";

/** A bill as one bar, cut between those who pay. Lines are dragged, people join and leave. */
export const SplitBill = Object.assign(SplitBillRoot, {
  Root: SplitBillRoot,
  Head: SplitBillHead,
  Total: SplitBillTotal,
  Bar: SplitBillBar,
  People: SplitBillPeople,
  Person: SplitBillPersonRow,
  PersonCheck: SplitBillPersonCheck,
  PersonName: SplitBillPersonName,
  PersonAmount: SplitBillPersonAmount,
  Footer: SplitBillFooter,
  EvenButton: SplitBillEvenButton,
});

/** The props of all parts by name, such as `SplitBill["RootProps"]`. */
export type SplitBill = {
  Props: SplitBillRootProps;
  RootProps: SplitBillRootProps;
  HeadProps: SplitBillHeadProps;
  TotalProps: SplitBillTotalProps;
  BarProps: SplitBillBarProps;
  PeopleProps: SplitBillPeopleProps;
  PersonProps: SplitBillPersonProps;
  PersonCheckProps: SplitBillPersonCheckProps;
  PersonNameProps: SplitBillPersonNameProps;
  PersonAmountProps: SplitBillPersonAmountProps;
  FooterProps: SplitBillFooterProps;
  EvenButtonProps: SplitBillEvenButtonProps;
};

export type { SplitBillValue } from "@rivetjs/cdk/split-bill";
export { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
export type { SplitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
export * from "./bar.tsx";
export type { SplitBillPerson } from "./bill-props.ts";
export { useSplitBill } from "./context.ts";
export type { SplitBillState } from "./context.ts";
export * from "./footer.tsx";
export * from "./head.tsx";
export type { SplitBillLabels } from "./labels.ts";
export * from "./people.tsx";
export * from "./person.tsx";
export * from "./root.tsx";
export type { SplitBillRootProps as SplitBillProps } from "./root.tsx";
