import { TicketStubMain, TicketStubRoot, TicketStubStub } from "./ticket-stub.tsx";

/* -------------------------------------------------------------------------------------------------
 * Compound Component
 * -----------------------------------------------------------------------------------------------*/
export const TicketStub = Object.assign(TicketStubRoot, {
  Root: TicketStubRoot,
  Main: TicketStubMain,
  Stub: TicketStubStub,
});

/* -------------------------------------------------------------------------------------------------
 * Named Component
 * -----------------------------------------------------------------------------------------------*/
export { TicketStubMain, TicketStubRoot, TicketStubStub } from "./ticket-stub.tsx";

export type { TicketStubMainProps, TicketStubRootProps, TicketStubStubProps } from "./ticket-stub.tsx";

/* -------------------------------------------------------------------------------------------------
 * Variants
 * -----------------------------------------------------------------------------------------------*/
export { ticketStubVariants } from "../../../styles/src/components/ticket-stub/index.ts";

export type { TicketStubVariants } from "../../../styles/src/components/ticket-stub/index.ts";
