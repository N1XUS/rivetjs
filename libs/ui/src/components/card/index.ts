// Ported from HeroUI v3.2.6 packages/react/src/components/card/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import type {
  CardContentDivProps,
  CardDescriptionPProps,
  CardFooterDivProps,
  CardHeaderDivProps,
  CardRootDivProps,
  CardTitleH3Props,
} from "./card.tsx";
import { CardContent, CardDescription, CardFooter, CardHeader, CardRoot, CardTitle } from "./card.tsx";

/** A box for things that belong together, with title, content and a row of buttons. */
export const Card = Object.assign(CardRoot, {
  Root: CardRoot,
  Header: CardHeader,
  Title: CardTitle,
  Description: CardDescription,
  Content: CardContent,
  Footer: CardFooter,
});

/** The props of all parts by name, such as `Card["HeaderProps"]`. */
export type Card = {
  Props: CardRootDivProps;
  RootProps: CardRootDivProps;
  HeaderProps: CardHeaderDivProps;
  TitleProps: CardTitleH3Props;
  DescriptionProps: CardDescriptionPProps;
  ContentProps: CardContentDivProps;
  FooterProps: CardFooterDivProps;
};

export { CardRoot, CardHeader, CardTitle, CardDescription, CardContent, CardFooter };

export type {
  CardRootProps,
  CardRootProps as CardProps,
  CardHeaderProps,
  CardTitleProps,
  CardDescriptionProps,
  CardContentProps,
  CardFooterProps,
} from "./card.tsx";

export { cardVariants } from "../../../styles/src/components/card/index.ts";

export type { CardVariants } from "../../../styles/src/components/card/index.ts";
