import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";

const redis = Redis.fromEnv();

const sessionId = `test-${randomUUID()}`;
const transactionId = `MOCK-${randomUUID()}`;

const key = `demo:transaction:${sessionId}:${transactionId}`;

// Same Lua logic used by updateStoredTransaction.
const UPDATE_SCRIPT = `
  local raw = redis.call("GET", KEYS[1])

  if not raw then
    return 0
  end

  local transaction = cjson.decode(raw)

  if transaction.status ~= "pending" then
    return -1
  end

  transaction.status = ARGV[1]
  transaction.message = ARGV[2]
  transaction.updatedAt = ARGV[3]

  redis.call(
    "SET",
    KEYS[1],
    cjson.encode(transaction),
    "KEEPTTL"
  )

  return 1
`;

async function update(status) {
  const message =
    status === "success"
      ? "Mock payment completed successfully"
      : "Mock payment failed";

  return redis.eval(
    UPDATE_SCRIPT,
    [key],
    [status, message, new Date().toISOString()]
  );
}

async function main() {
  try {
    console.log("1. Criar transacção pending...");

    const now = new Date().toISOString();

    await redis.set(
      key,
      {
        transactionId,
        sessionId,
        status: "pending",
        message: "Mock payment is pending",
        createdAt: now,
        updatedAt: now,
      },
      { ex: 60 }
    );

    console.log("2. Enviar duas actualizações concorrentes...");

    const [successResult, failedResult] = await Promise.all([
      update("success"),
      update("failed"),
    ]);

    console.log("Resultado success:", successResult);
    console.log("Resultado failed:", failedResult);

    // Exactly one update must succeed.
    assert.deepEqual(
      [successResult, failedResult].sort((a, b) => a - b),
      [-1, 1]
    );

    console.log("3. Verificar o estado persistido...");

    const stored = await redis.get(key);

    assert.ok(stored);

    const winningStatus =
      successResult === 1 ? "success" : "failed";

    assert.equal(stored.status, winningStatus);

    console.log("Estado final:", stored.status);

    console.log("4. Tentar alterar novamente...");

    const retryResult = await update(
      winningStatus === "success" ? "failed" : "success"
    );

    assert.equal(retryResult, -1);

    const afterRetry = await redis.get(key);

    assert.equal(afterRetry.status, winningStatus);

    console.log("5. Verificar TTL...");

    const ttl = await redis.ttl(key);

    assert.ok(ttl > 0 && ttl <= 60);

    console.log("TTL restante:", ttl, "segundos");

    console.log("Todos os testes de concorrência passaram!");
  } finally {
    await redis.del(key);
    console.log("Dados de teste eliminados.");
  }
}

main().catch((error) => {
  console.error("Teste de concorrência falhou:", error);
  process.exitCode = 1;
});
