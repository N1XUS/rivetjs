import {
  TicketStubMain,
  TicketStubRoot,
  TicketStubSpinner,
  TicketStubStamp,
  TicketStubStub,
} from "./ticket-stub.tsx";
import type {
  TicketStubRootProps,
  TicketStubMainProps,
  TicketStubSpinnerProps,
  TicketStubStampProps,
  TicketStubStubProps,
} from "./ticket-stub.tsx";

/** A ticket for something that is used once. Its stub is torn off by hand, then the stamp lands. */
export const TicketStub = Object.assign(TicketStubRoot, {
  Root: TicketStubRoot,
  Main: TicketStubMain,
  Spinner: TicketStubSpinner,
  Stamp: TicketStubStamp,
  Stub: TicketStubStub,
});

/** The props of all parts by name, such as `TicketStub["StubProps"]`. */
export type TicketStub = {
  Props: TicketStubRootProps;
  RootProps: TicketStubRootProps;
  MainProps: TicketStubMainProps;
  SpinnerProps: TicketStubSpinnerProps;
  StampProps: TicketStubStampProps;
  StubProps: TicketStubStubProps;
};

export {
  TicketStubMain,
  TicketStubRoot,
  TicketStubSpinner,
  TicketStubStamp,
  TicketStubStub,
  useTicketStub,
} from "./ticket-stub.tsx";
export type {
  TicketStubControls,
  TicketStubLabels,
  TicketStubRootProps,
  TicketStubMainProps,
  TicketStubSpinnerProps,
  TicketStubStampProps,
  TicketStubStubProps,
  TicketStubRootProps as TicketStubProps,
} from "./ticket-stub.tsx";
export type { TicketStubState } from "@rivetjs/cdk/ticket-stub";

export { ticketStubVariants } from "../../../styles/src/components/ticket-stub/index.ts";

export type { TicketStubVariants } from "../../../styles/src/components/ticket-stub/index.ts";
