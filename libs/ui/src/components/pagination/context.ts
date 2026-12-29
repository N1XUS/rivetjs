// Ported from HeroUI v3.2.6 packages/react/src/components/pagination/pagination.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { createContext } from "@rivetjs/reactivity";

import { paginationVariants } from "../../../styles/src/components/pagination/index.ts";
import type { PaginationVariants } from "../../../styles/src/components/pagination/index.ts";

/** What the root shares with its parts. Empty for parts that stand outside of a `Pagination`. */
export interface PaginationContextValue {
  /** The size of the root, `undefined` for the default one. */
  size?: PaginationVariants["size"];
  /** Set inside of a `Pagination`: parts outside of one take only the classes of the app. */
  inPagination?: boolean;
}

/** Connects the root with its parts. */
export const PaginationContext = createContext<PaginationContextValue>({});

/** The functions that give the class of each part. */
type PaginationSlots = ReturnType<typeof paginationVariants>;

const SLOTS: Partial<Record<NonNullable<PaginationVariants["size"]> | "default", PaginationSlots>> = {};

/** The classes for a size, worked out once. */
export const slotsFor = (size: PaginationVariants["size"]): PaginationSlots =>
  (SLOTS[size ?? "default"] ??= paginationVariants({ size }));

/** The classes for a part, `undefined` outside of a `Pagination`. */
export const slotsOf = (context: PaginationContextValue): PaginationSlots | undefined =>
  context.inPagination ? slotsFor(context.size) : undefined;
