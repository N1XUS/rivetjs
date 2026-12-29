import "../../../out/button.css";
import "../../../out/branches.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const branchesVariants = tv({
  slots: {
    action: "branches__action",
    actions: "branches__actions",
    base: "branches",
    button: "branches__button",
    buttons: "branches__buttons",
    commit: "branches__commit",
    current: "branches__current",
    description: "branches__description",
    fold: "branches__fold",
    footer: "branches__footer",
    graph: "branches__graph",
    header: "branches__header",
    icon: "branches__icon",
    id: "branches__action branches__id",
    lines: "branches__lines",
    mark: "branches__mark",
    name: "branches__name",
    names: "branches__names",
    press: "branches__press",
    repository: "branches__repository",
    rows: "branches__rows",
    sheet: "branches__sheet",
    status: "branches__status",
    text: "branches__text",
    title: "branches__title",
    undo: "branches__undo",
    word: "branches__word",
  },
});

export type BranchesVariants = VariantProps<typeof branchesVariants>;
