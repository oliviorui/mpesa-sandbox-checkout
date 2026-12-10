import "server-only";

import { randomUUID } from "node:crypto";

import { getRedis } from "./redis";
import { SESSION_TTL_SECONDS } from "./demo-constants";

export type StoredDemoSession = {
  id: string;
  createdAt: string;
};

function sessionKey(id: string): string {
  return `demo:session:${id}`;
}

export async function createStoredSession(): Promise<StoredDemoSession> {
  const redis = getRedis();

  const session: StoredDemoSession = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const result = await redis.set(
    sessionKey(session.id),
    session,
    {
      ex: SESSION_TTL_SECONDS,
      nx: true,
    }
  );

  if (result !== "OK") {
    throw new Error("Could not create demo session");
  }

  return session;
}

export async function getStoredSession(
  id: string | undefined
): Promise<StoredDemoSession | null> {
  if (!id) {
    return null;
  }

  return getRedis().get<StoredDemoSession>(
    sessionKey(id)
  );
}

export async function deleteStoredSession(
  id: string
): Promise<void> {
  await getRedis().del(sessionKey(id));
}
