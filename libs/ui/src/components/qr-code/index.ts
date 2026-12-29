import { QRCodeRoot } from "./qr-code.tsx";
import type { QRCodeRootProps } from "./qr-code.tsx";

/** A QR code for a text, such as a link or the access to a Wi-Fi. */
export const QRCode = Object.assign(QRCodeRoot, {
  Root: QRCodeRoot,
});

/** The props of the code by name, such as `QRCode["RootProps"]`. */
export type QRCode = {
  Props: QRCodeRootProps;
  RootProps: QRCodeRootProps;
};

export { QRCodeRoot } from "./qr-code.tsx";
export type { QRCodeRootProps, QRCodeRootProps as QRCodeProps } from "./qr-code.tsx";
export type { QrEcc as QRCodeEcc, QrShape as QRCodeShape } from "@rivetjs/cdk/qr-code";

export { qrCodeVariants } from "../../../styles/src/components/qr-code/index.ts";

export type { QRCodeVariants } from "../../../styles/src/components/qr-code/index.ts";
