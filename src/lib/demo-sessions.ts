import "server-only";

import { randomUUID } from "node:crypto";
import { Mpesa } from "@oliviorui/mpesa-node-sdk";

import {
  MAX_TRANSACTIONS_PER_SESSION,
  SESSION_TTL_SECONDS,
} from "./demo-constants";

export { MAX_TRANSACTIONS_PER_SESSION };

export const SESSION_COOKIE = "mpesa_demo_session";

export const SESSION_TTL_MS =
  SESSION_TTL_SECONDS * 1000;


type DemoSession = {
  mpesa: Mpesa;
  lastAccessedAt: number;
};

const globalForSessions = globalThis as typeof globalThis & {
  mpesaDemoSessions?: Map<string, DemoSession>;
};

const sessions =
  globalForSessions.mpesaDemoSessions ??
  new Map<string, DemoSession>();

if (process.env.NODE_ENV === "development") {
  globalForSessions.mpesaDemoSessions = sessions;
}

function createMpesaClient(): Mpesa {
  return new Mpesa({
    apiKey: "local-mock-only",
    environment: "sandbox",
  });
}

function cleanupExpiredSessions(): void {
  const now = Date.now();

  for (const [id, session] of sessions) {
    if (now - session.lastAccessedAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
}

export function createDemoSession(): {
  id: string;
  mpesa: Mpesa;
} {
  cleanupExpiredSessions();

  const id = randomUUID();
  const mpesa = createMpesaClient();

  sessions.set(id, {
    mpesa,
    lastAccessedAt: Date.now(),
  });

  return { id, mpesa };
}

export function getDemoSession(
  id: string | undefined
): Mpesa | null {
  if (!id) {
    return null;
  }

  const session = sessions.get(id);

  if (!session) {
    return null;
  }

  const now = Date.now();

  if (now - session.lastAccessedAt > SESSION_TTL_MS) {
    sessions.delete(id);
    return null;
  }

  session.lastAccessedAt = now;

  return session.mpesa;
}
