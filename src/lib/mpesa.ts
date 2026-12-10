import "server-only";

import { Mpesa } from "@oliviorui/mpesa-node-sdk";

const globalForMpesa = globalThis as typeof globalThis & {
  mpesaDemo?: Mpesa;
};

export const mpesa =
  globalForMpesa.mpesaDemo ??
  new Mpesa({
    apiKey: "local-mock-only",
    environment: "sandbox",
  });

if (process.env.NODE_ENV !== "production") {
  globalForMpesa.mpesaDemo = mpesa;
}
