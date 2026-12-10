import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

const sessionId = `test-${randomUUID()}`;
const historyKey = `demo:history:${sessionId}`;

const MAX_TRANSACTIONS = 25;
const TOTAL_REQUESTS = 30;
const TTL_SECONDS = 120;

// Mirrors CREATE_TRANSACTION_SCRIPT from redis-transactions.ts.
const CREATE_SCRIPT = `
  if redis.call("EXISTS", KEYS[1]) == 1 then
    return -1
  end

  local count = redis.call("LLEN", KEYS[2])
  local maxTransactions = tonumber(ARGV[3])

  if count >= maxTransactions then
    return 0
  end

  redis.call(
    "SET",
    KEYS[1],
    ARGV[1],
    "EX",
    tonumber(ARGV[2])
  )

  redis.call("LPUSH", KEYS[2], ARGV[4])

  redis.call(
    "EXPIRE",
    KEYS[2],
    tonumber(ARGV[2])
  )

  return 1
`;

const transactionIds = Array.from(
  { length: TOTAL_REQUESTS },
  () => `MOCK-${randomUUID()}`
);

function transactionKey(id) {
  return `demo:transaction:${sessionId}:${id}`;
}

async function createTransaction(id) {
  const now = new Date().toISOString();

  const transaction = {
    transactionId: id,
    sessionId,
    status: "pending",
    message: "Mock payment is pending",
    createdAt: now,
    updatedAt: now,
  };

  return redis.eval(
    CREATE_SCRIPT,
    [transactionKey(id), historyKey],
    [
      JSON.stringify(transaction),
      String(TTL_SECONDS),
      String(MAX_TRANSACTIONS),
      id,
    ]
  );
}

async function main() {
  try {
    console.log("1. Enviar 30 pedidos concorrentes...");

    const results = await Promise.all(
      transactionIds.map(createTransaction)
    );

    const accepted = results.filter(
      (result) => result === 1
    ).length;

    const rejected = results.filter(
      (result) => result === 0
    ).length;

    console.log("Aceites:", accepted);
    console.log("Rejeitados:", rejected);

    assert.equal(accepted, 25);
    assert.equal(rejected, 5);

    console.log("2. Consultar histórico...");

    const history = await redis.lrange(
      historyKey,
      0,
      -1
    );

    assert.equal(history.length, 25);
    assert.equal(new Set(history).size, 25);

    console.log(
      "Transacções no histórico:",
      history.length
    );

    console.log("3. Testar ID duplicado...");

    const existingId = history[0];

    const duplicateResult =
      await createTransaction(existingId);

    assert.equal(duplicateResult, -1);

    const countAfterDuplicate =
      await redis.llen(historyKey);

    assert.equal(countAfterDuplicate, 25);

    console.log("Duplicação bloqueada.");

    console.log("4. Verificar persistência...");

    const stored = await redis.get(
      transactionKey(existingId)
    );

    assert.ok(stored);
    assert.equal(stored.transactionId, existingId);
    assert.equal(stored.status, "pending");

    console.log("5. Verificar TTL...");

    const ttl = await redis.ttl(historyKey);

    assert.ok(ttl > 0 && ttl <= TTL_SECONDS);

    console.log("TTL restante:", ttl, "segundos");

    console.log(
      "Todos os testes de criação concorrente passaram!"
    );
  } finally {
    console.log("A eliminar dados de teste...");

    // Only delete keys generated for this test session.
    const keys = [
      historyKey,
      ...transactionIds.map(transactionKey),
    ];

    await redis.del(...keys);

    console.log("Dados de teste eliminados.");
  }
}

main().catch((error) => {
  console.error("Redis creation test failed:", error);
  process.exitCode = 1;
});
