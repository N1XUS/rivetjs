import "../../../out/ticket-stub.css";
import type {VariantProps} from "tailwind-variants";

import {tv} from "../../utils/tv.ts";

export const ticketStubVariants = tv({
  slots: {
    base: "ticket-stub",
    main: "ticket-stub__main",
    spinner: "ticket-stub__spinner",
    stamp: "ticket-stub__stamp",
    status: "ticket-stub__status",
    stub: "ticket-stub__stub",
  },
});

export type TicketStubVariants = VariantProps<typeof ticketStubVariants>;
