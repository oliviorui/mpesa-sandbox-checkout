import assert from "node:assert/strict";

import { getRedis } from "../src/lib/redis";
import {
  createStoredSession,
  getStoredSession,
  deleteStoredSession,
} from "../src/lib/redis-sessions";

import {
  SESSION_TTL_SECONDS,
} from "../src/lib/demo-constants";

async function main() {
  const redis = getRedis();

  console.log("1. Criar sessão no Redis...");

  const session = await createStoredSession();

  try {
    assert.ok(session.id);
    assert.ok(session.createdAt);

    console.log("2. Consultar sessão...");

    const stored = await getStoredSession(session.id);

    assert.deepEqual(stored, session);

    console.log("3. Consultar sessão inexistente...");

    const missing = await getStoredSession(
      "nonexistent-session"
    );

    assert.equal(missing, null);

    console.log("4. Verificar TTL...");

    const ttl = await redis.ttl(
      `demo:session:${session.id}`
    );

    assert.ok(
      ttl > 0 && ttl <= SESSION_TTL_SECONDS
    );

    console.log("TTL:", ttl, "segundos");

    console.log("Todos os testes de sessão passaram!");
  } finally {
    console.log("5. Eliminar sessão de teste...");

    await deleteStoredSession(session.id);

    const deleted = await getStoredSession(session.id);

    assert.equal(deleted, null);

    console.log("Sessão eliminada.");
  }
}

main().catch((error) => {
  console.error("Redis session test failed:", error);
  process.exitCode = 1;
});
