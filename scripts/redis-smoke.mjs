import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

const testId = randomUUID();
const sessionId = `test-${testId}`;

const transactionKey =
  `demo:test:transaction:${sessionId}`;

const historyKey =
  `demo:test:history:${sessionId}`;

const transaction = {
  transactionId: `MOCK-${randomUUID()}`,
  sessionId,
  status: "pending",
  message: "Mock payment is pending",
};

async function main() {
  try {
    console.log("1. Guardar transacção...");

    await redis.set(transactionKey, transaction, {
      ex: 60,
    });

    console.log("2. Recuperar transacção...");

    const stored = await redis.get(transactionKey);

    assert.deepEqual(stored, transaction);

    console.log("3. Adicionar ao histórico...");

    await redis.lpush(
      historyKey,
      transaction.transactionId
    );

    await redis.expire(historyKey, 60);

    const history = await redis.lrange(
      historyKey,
      0,
      -1
    );

    assert.deepEqual(history, [
      transaction.transactionId,
    ]);

    console.log("4. Verificar expiração...");

    const transactionTTL = await redis.ttl(
      transactionKey
    );

    const historyTTL = await redis.ttl(
      historyKey
    );

    assert.ok(transactionTTL > 0);
    assert.ok(historyTTL > 0);

    console.log("5. Validar isolamento por sessão...");

    const otherSessionKey =
      `demo:test:transaction:other-${testId}`;

    const otherSessionData =
      await redis.get(otherSessionKey);

    assert.equal(otherSessionData, null);

    console.log("Todos os testes Redis passaram!");
  } finally {
    await redis.del(transactionKey, historyKey);

    console.log("Dados de teste eliminados.");
  }
}

main().catch((error) => {
  console.error("Redis integration test failed:", error);
  process.exitCode = 1;
});
