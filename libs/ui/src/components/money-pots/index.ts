import { MoneyPotsDrop, MoneyPotsDrops } from "./drops.tsx";
import type { MoneyPotsDropProps, MoneyPotsDropsProps } from "./drops.tsx";
import { MoneyPotsHint } from "./hint.tsx";
import type { MoneyPotsHintProps } from "./hint.tsx";
import { MoneyPotsPotAmount, MoneyPotsPotGoal, MoneyPotsPotName } from "./pot-texts.tsx";
import type { MoneyPotsPotAmountProps, MoneyPotsPotGoalProps, MoneyPotsPotNameProps } from "./pot-texts.tsx";
import { MoneyPotsPot } from "./pot.tsx";
import type { MoneyPotsPotProps } from "./pot.tsx";
import { MoneyPotsPots } from "./pots.tsx";
import type { MoneyPotsPotsProps } from "./pots.tsx";
import { MoneyPotsRoot } from "./root.tsx";
import type { MoneyPotsRootProps } from "./root.tsx";
import { MoneyPotsTank } from "./tank.tsx";
import type { MoneyPotsTankProps } from "./tank.tsx";

/** Savings as glasses: a drop of money is pulled out of one and falls into another. */
export const MoneyPots = Object.assign(MoneyPotsRoot, {
  Root: MoneyPotsRoot,
  Hint: MoneyPotsHint,
  Pots: MoneyPotsPots,
  Pot: MoneyPotsPot,
  Tank: MoneyPotsTank,
  PotName: MoneyPotsPotName,
  PotAmount: MoneyPotsPotAmount,
  PotGoal: MoneyPotsPotGoal,
  Drops: MoneyPotsDrops,
  Drop: MoneyPotsDrop,
});

/** The props of all parts by name, such as `MoneyPots["RootProps"]`. */
export type MoneyPots = {
  Props: MoneyPotsRootProps;
  RootProps: MoneyPotsRootProps;
  HintProps: MoneyPotsHintProps;
  PotsProps: MoneyPotsPotsProps;
  PotProps: MoneyPotsPotProps;
  TankProps: MoneyPotsTankProps;
  PotNameProps: MoneyPotsPotNameProps;
  PotAmountProps: MoneyPotsPotAmountProps;
  PotGoalProps: MoneyPotsPotGoalProps;
  DropsProps: MoneyPotsDropsProps;
  DropProps: MoneyPotsDropProps;
};

export type { MoneyPotsEvent } from "@rivetjs/cdk/money-pots";
export { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
export type { MoneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
export { useMoneyPots } from "./context.ts";
export type { MoneyPotsControls } from "./context.ts";
export * from "./drops.tsx";
export * from "./hint.tsx";
export type { MoneyPotsLabels } from "./labels.ts";
export type { MoneyPotState } from "./pot-context.ts";
export * from "./pot-texts.tsx";
export * from "./pot.tsx";
export type { MoneyPot } from "./pots-props.ts";
export * from "./pots.tsx";
export * from "./root.tsx";
export type { MoneyPotsRootProps as MoneyPotsProps } from "./root.tsx";
export * from "./tank.tsx";
